import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * A rigid long cane's lengths, read at a maker's listing.
 */
export const LONG_CANE_LENGTH_SOURCE: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "document",
      title: "Ambutech, rigid fiberglass long cane with a pencil tip",
      place: "the Maxi Aids listing",
      reads: "available in lengths from 36 to 60 in",
    },
    {
      type: "document",
      title: "Kim, Wall Emerson and Naghshineh 2017",
      place: "the standard length",
      reads: "a cane fitted to the sternum",
    },
  ],
};
