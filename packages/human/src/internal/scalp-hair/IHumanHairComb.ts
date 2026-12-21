import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** One root to comb and the extent of its guide. */
export interface IHumanHairComb {
  /** Root ordinal in the equal-area sequence. */
  readonly index: number;

  /** Root on the skin, figure metres. */
  readonly position: AutoMovieVector3Tuple;

  /** Unit outward skin normal at the root. */
  readonly normal: AutoMovieVector3Tuple;

  /**
   * Length of the guide, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly length: number;

  /**
   * Mean of that length over the cut, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly mean: number;

  /**
   * Steps over the length.
   *
   * @type uint32
   * @minimum 1
   */
  readonly steps: number;

  /**
   * Steps to comb from the root. Past `steps` the guide runs on as it fell at
   * its end.
   *
   * @type uint32
   * @minimum 1
   */
  readonly extent: number;
}
