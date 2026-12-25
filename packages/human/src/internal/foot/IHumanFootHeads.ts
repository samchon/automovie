import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** The metatarsal heads of a foot. */
export namespace IHumanFootHeads {
  /** The heads and their mean. */
  export interface IHeads {
    /** Head centres, hallux first, left frame. */
    heads: AutoMovieVector3Tuple[];

    /** Mean of the heads, left frame. */
    ball: AutoMovieVector3Tuple;
  }
}
