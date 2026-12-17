import type { IAutoMovieEnvironmentReliefNoise } from "./IAutoMovieEnvironmentReliefNoise";
import type { IAutoMovieEnvironmentReliefPlane } from "./IAutoMovieEnvironmentReliefPlane";

/** The ground before grading. */
export type IAutoMovieEnvironmentRelief =
  | IAutoMovieEnvironmentReliefPlane
  | IAutoMovieEnvironmentReliefNoise;
