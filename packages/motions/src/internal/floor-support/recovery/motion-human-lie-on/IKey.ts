import type {
  IAutoMovieMotionHumanLieDown,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One key of the route: the body's tilt and joints, the heading they are
 * written under, the hips joint's world point and whether the body lies on
 * the surface there.
 */
export interface IKey {
  pose: IAutoMovieMotionHumanLieDown.IPose;
  yaw: number;
  hips: IAutoMovieVector3;
  lying: boolean;
}
