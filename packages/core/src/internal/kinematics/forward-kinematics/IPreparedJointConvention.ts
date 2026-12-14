import type {
  IAutoMovieJointAxes,
  IAutoMovieRestFrame,
} from "@automovie/interface";

/** A joint convention with a normalized basis ready for conversion. */
export interface IPreparedJointConvention {
  /**
   * The raw axes, as their own copy.
   */
  readonly axes: IAutoMovieJointAxes;

  /**
   * The normalized basis of those axes.
   */
  readonly basis: IAutoMovieJointAxes;

  /**
   * The affine clinical maps, absent for rest-relative angles.
   */
  readonly frame: IAutoMovieRestFrame | undefined;
}
