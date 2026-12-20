import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieMotionFlightImpact,
} from "@automovie/interface";

export interface ILanding {
  readonly shape: IAutoMovieEnvironmentCollisionShape;
  readonly impact: IAutoMovieMotionFlightImpact;
}
