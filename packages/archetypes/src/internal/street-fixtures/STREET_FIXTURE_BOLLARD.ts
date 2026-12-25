import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * The pipe bollards read.
 */
export const STREET_FIXTURE_BOLLARD: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "web",
      title: "Reliance Foundry, R-1040-S10 bollard drawing",
      address: "https://www.reliance-foundry.com/wp-content/uploads/r-1040-s10-bollard-product-drawing.pdf",
      reads: "36 in above grade",
    },
    {
      type: "web",
      title: "Reliance Foundry, R-1007 bollard drawing",
      address: "https://www.reliance-foundry.com/wp-content/uploads/r-1007-xx-bollard-product-drawing.pdf",
      reads: "steel pipe bollards -04, -06, -08 and -10 of 4.50, 6.625, 8.625 and 10.750 in diameter weighing 76, 133, 200 and 284 lb",
    },
  ],
};
