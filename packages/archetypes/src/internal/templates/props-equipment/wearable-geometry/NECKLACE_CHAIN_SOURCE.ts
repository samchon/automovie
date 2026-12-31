import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * A chain long enough to pass over a head: the matinee to the lower opera
 * lengths.
 */
export const NECKLACE_CHAIN_SOURCE: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "document",
      title: "Blue Nile",
      place: "Necklace length chart",
    },
    {
      type: "document",
      title: "LoveToKnow",
      place: "Necklace length guide",
    },
  ],
  reads: "matinee 20 to 24 in, opera from 24 to about 34 in; the coarse rigid loop takes 26 to 30 in, long enough to pass over a head",
};
