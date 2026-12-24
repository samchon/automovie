import type { IAutoMovieRigRange } from "@automovie/interface";

/** The range of a twist at one swing. */
export interface ITwistRoom {
  /** Both bounds, degrees. */
  readonly range: IAutoMovieRigRange;

  /** Change of both bounds for one degree of the first value of the swing. */
  readonly byX: IAutoMovieRigRange;

  /** The same for the second one. */
  readonly byY: IAutoMovieRigRange;
}
