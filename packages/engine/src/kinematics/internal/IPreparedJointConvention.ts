import type {
  IAutoMovieJointAxes,
  IAutoMovieRestFrame,
} from "@automovie/interface";

/*
 * One bone's clinical inputs, admitted once.
 */
export interface IPreparedJointConvention {
  /*
   * The raw axes, as their own copy.
   */
  readonly axes: IAutoMovieJointAxes;

  /*
   * The normalized basis of those axes.
   */
  readonly basis: IAutoMovieJointAxes;

  /*
   * The affine clinical maps, absent for rest-relative angles.
   */
  readonly frame: IAutoMovieRestFrame | undefined;
}
