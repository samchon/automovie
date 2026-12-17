import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** One root to comb and the extent of its guide. */
export interface IHumanHairComb {
  /** Root on the skin, figure metres. */
  readonly position: AutoMovieVector3Tuple;

  /** Unit outward skin normal at the root. */
  readonly normal: AutoMovieVector3Tuple;

  /**
   * Length over which the comb relaxes from launch to hang, metres.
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
   * Level the guide is cut at, the figure's height in metres. Null ends it at
   * its length instead.
   */
  readonly hem: number | null;
}
