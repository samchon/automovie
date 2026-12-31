import type { IAutoMovieVector3 } from "@automovie/interface";

/** A width of a solid that would fall between the corners of a surface divided for its other widths. */
export interface IThinWidth {
  /** Middle of the solid in the axes of the surface, metres. */
  readonly middle: IAutoMovieVector3;

  /** Unit axis along which a sheet is thin, or around which a round rod is, in the axes of the surface. */
  readonly along: IAutoMovieVector3;

  /** Whether the solid is a rod, which is as thin in every direction across its axis. */
  readonly round: boolean;

  /** Half of the width, metres. */
  readonly half: number;

  /** Greatest edge in which it still shows, metres. */
  readonly size: number;

  /** How far from the surface along its normal the solid still counts, metres. */
  readonly reach: number;
}
