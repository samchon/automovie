import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IFlightLandingTouchdown {
  posture: IAutoMovieMotionHumanPosture;
  /** The root's incoming velocity, metres per second. */
  velocity: IAutoMovieVector3;
}
