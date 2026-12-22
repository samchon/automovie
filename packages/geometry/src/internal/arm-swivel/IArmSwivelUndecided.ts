import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** Swivels whose admission by one joint is not decided, degrees. */
export interface IArmSwivelUndecided {
  /** The joint left undecided. */
  readonly joint: AutoMovieHumanoidBone;

  /** The first undecided swivel, within the turn from 0 to 360. */
  readonly from: number;

  /** The last undecided swivel, within the turn from 0 to 360. */
  readonly to: number;

  /**
   * How far the excess may lie from the tolerance anywhere in the sector,
   * degrees; null when nothing bounds it, for a limit that couples two axes.
   */
  readonly boundDegrees: number | null;
}
