import React from 'react';
import type { Metadata } from 'next';
import { getArticlesByCategory, CATEGORIES, getCategoryBySlug } from '@/lib/newsService';
import ArticleCard from '@/components/ArticleCard';
import SectionHeader from '@/components/SectionHeader';
import Link from 'next/link';

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.businessbulletin.in';

export async function generateStaticParams() {
  return [
    { slug: 'markets' },
    { slug: 'economy' },
    { slug: 'pf' },
    { slug: 'smart-investor' },
    { slug: 'technology' },
    { slug: 'cricket' },
    { slug: 'companies' },
    { slug: 'opinion' },
  ];
}

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const dbCategory = await getCategoryBySlug(slug);
  const staticCat = CATEGORIES.find((c) => c.id === slug);

  const rawTitle = dbCategory?.metaTitle || (staticCat ? `${staticCat.name} News` : `${slug.replace('-', ' ')} News`);
  const title = rawTitle.replace(/\s*\|\s*BusinessBulletin\s*$/i, '');
  const description =
    dbCategory?.metaDescription ||
    `Read the latest ${title.toLowerCase()} updates, breaking headlines, in-depth analysis, and reports at BusinessBulletin.`;
  const canonicalUrl = dbCategory?.canonicalUrl || `${SITE_URL}/category/${slug}`;
  const keywords = dbCategory?.metaKeywords
    ? dbCategory.metaKeywords.split(',').map((k) => k.trim()).filter(Boolean)
    : undefined;

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: 'website',
      url: canonicalUrl,
      title: `${title} | BusinessBulletin`,
      description,
      siteName: 'BusinessBulletin',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | BusinessBulletin`,
      description,
    },
  };
}

export default async function CategoryPage({ params }: PageProps) {
  const { slug } = await params;
  const dbCategory = await getCategoryBySlug(slug);
  const staticCat = CATEGORIES.find((c) => c.id === slug);

  const categoryArticles = await getArticlesByCategory(slug);
  const allArticles = await getArticlesByCategory('all');
  const trendingArticles = allArticles.slice(0, 6);

  const title = dbCategory?.name || (staticCat ? staticCat.name : slug.replace('-', ' ').toUpperCase());
  const description =
    dbCategory?.description ||
    `Latest updates, analysis and breaking headlines from the ${title} desk.`;
  const canonicalUrl = dbCategory?.canonicalUrl || `${SITE_URL}/category/${slug}`;

  // Default fallback schema if none custom set in admin
  const fallbackSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `${title} News & Analysis`,
    url: canonicalUrl,
    description,
    publisher: {
      '@type': 'Organization',
      name: 'BusinessBulletin',
      url: SITE_URL,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/updatedlogo.svg`,
      },
    },
  };

  const schemaJson = dbCategory?.schemaMarkup && dbCategory.schemaMarkup.trim().startsWith('{')
    ? dbCategory.schemaMarkup
    : JSON.stringify(fallbackSchema);

  return (
    <div className="space-y-6">
      {/* JSON-LD Schema Markup */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: schemaJson }}
      />

      {/* Category Breadcrumb & Title */}
      <div className="bg-white p-4 border border-[#dbe7f5] rounded-xs font-sans">
        <div className="text-xs text-gray-500 mb-1 flex items-center gap-1">
          <Link href="/" className="hover:text-[#0069f7]">Home</Link>
          <span>/</span>
          <span className="font-semibold text-gray-800 capitalize">{title}</span>
        </div>
        <h1 className="font-serif font-black text-2xl sm:text-3xl text-[#01142e] uppercase tracking-wide">
          {title}
        </h1>
        <p className="text-xs text-gray-500 mt-1">
          {description}
        </p>

        {/* Subcategories / Topics Pills if present */}
        {dbCategory?.subCategories && dbCategory.subCategories.length > 0 && (
          <div className="mt-3 pt-3 border-t border-gray-100 flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Topics:</span>
            {dbCategory.subCategories
              .filter((sub) => sub.status !== 'inactive')
              .map((sub) => (
                <span
                  key={sub.slug}
                  className="px-2.5 py-1 text-xs font-semibold rounded-full bg-blue-50 text-[#0069f7] border border-blue-200"
                >
                  {sub.name}
                </span>
              ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Main Category Feed (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {categoryArticles.length > 0 ? (
            <div className="space-y-4">
              {/* Lead Story (Big Hero) */}
              <div className="bg-white p-4 border border-[#dbe7f5] rounded-xs shadow-xs">
                <ArticleCard article={categoryArticles[0]} variant="featured" />
              </div>

              {/* Grid of other articles */}
              {categoryArticles.slice(1).length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {categoryArticles.slice(1).map((article) => (
                    <div key={article.id} className="bg-white p-4 border border-[#dbe7f5] rounded-xs shadow-xs">
                      <ArticleCard article={article} variant="standard" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white p-12 text-center border border-[#dbe7f5] rounded-xs font-sans">
              <h2 className="text-lg font-bold text-[#01142e] mb-2">No Articles Found</h2>
              <p className="text-sm text-gray-500 mb-4">
                We are currently updating our coverage for this category. Please check back shortly.
              </p>
              <Link
                href="/"
                className="inline-block bg-[#0069f7] text-white text-xs font-bold px-4 py-2 rounded-xs hover:bg-blue-700 transition"
              >
                Return to Homepage
              </Link>
            </div>
          )}
        </div>

        {/* Sidebar Trending & Updates (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-[#dbe7f5] p-4 rounded-xs shadow-xs font-sans">
            <SectionHeader title="Trending Across BusinessBulletin" />
            <div className="divide-y divide-gray-100 mt-3">
              {trendingArticles.map((article) => (
                <ArticleCard key={article.id} article={article} variant="compact" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
