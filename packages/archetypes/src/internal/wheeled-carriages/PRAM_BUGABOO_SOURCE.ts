import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * The maker's pram, read.
 */
export const PRAM_BUGABOO_SOURCE: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "web",
      title: "Modern Nursery, Bugaboo Fox 5",
      address: "https://www.modernnursery.com/collections/all/products/bugaboo-fox-5-stroller",
    },
    {
      type: "web",
      title: "Bugaboo, refurbished Fox 5 base",
      address: "https://www.bugaboo.com/fr-en/refurbished/refurbished-parts/refurbished-bugaboo-fox-5-base-graphitegrey-melange-PP100052022.html",
    },
    {
      type: "web",
      title: "Snuggle Bugz, Bugaboo Fox 5 review",
      address: "https://snugglebugz.ca/learning_centre/bugaboo-fox-5-stroller-review",
    },
  ],
  reads: "36.6 x 23.6 x 41.3 in open, 22.9 to 27.8 lb by configuration, 8.5 in front and 12 in rear wheels",
};
