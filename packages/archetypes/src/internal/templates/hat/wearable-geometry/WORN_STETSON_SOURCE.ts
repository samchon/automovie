import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * Fedoras, read.
 */
export const WORN_STETSON_SOURCE: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "web",
      title: "Village Hat Shop, Stetson Selby fur felt fedora",
      address: "https://www.villagehatshop.com/products/selby-fur-felt-fedora-hat",
      reads: "a 2 in brim on a 3 3/4 in crown for heads of 21 1/8 to 25 3/8 in round",
    },
    {
      type: "web",
      title: "DapperFam, Stetson Midtown wool fedora",
      address: "https://www.dapperfam.com/collections/hats/products/stetson-midtown-wool-pinch-front-wide-brim-fedora",
      reads: "a 3 3/4 in brim on a 4 1/2 in crown for heads of 21 1/4 to 25 1/8 in",
    },
  ],
};
