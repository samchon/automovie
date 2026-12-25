import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * A cloth, read.
 */
export const CLEANING_CLOTH_SOURCE: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "web",
      title: "The Nile, E-Cloth General Purpose Cloth",
      address: "https://www.thenile.co.nz/home/general-purpose-cloth-32x32x03cm/5037284206656",
      reads: "32 x 32 x 0.3 cm, 19 g",
    },
    {
      type: "web",
      title: "Desertcart, E-Cloth General Purpose Cleaning Cloths",
      address: "https://www.desertcart.co.za/products/53864487-e-cloth-general-purpose-cleaning-cloths",
      reads: "31.75 x 31.75 x 0.3 cm",
    },
  ],
};
