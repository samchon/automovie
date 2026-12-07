import type { IAutoMovieMotionHumanJacobian } from "@automovie/interface";

/**
 * The clinical turn that tilts the upper body without moving the planted feet.
 */
export const FLEXION: IAutoMovieMotionHumanJacobian.IVariable = {
  kind: "angle",
  bone: "spine",
  axis: 0,
};
