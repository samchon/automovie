import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** One interior cross section: its share and each column's 2-jet. */
export interface IConstructionSplitBandSectionsResultItem {
  t: number;
  jets: [
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
  ][];
}
