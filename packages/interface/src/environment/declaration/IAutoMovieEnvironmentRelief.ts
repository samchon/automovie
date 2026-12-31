import type { IAutoMovieEnvironmentReliefNoise } from "./IAutoMovieEnvironmentReliefNoise";
import type { IAutoMovieEnvironmentReliefPlane } from "./IAutoMovieEnvironmentReliefPlane";
import type { IAutoMovieEnvironmentReliefShaped } from "./IAutoMovieEnvironmentReliefShaped";

/** The ground before grading. */
export type IAutoMovieEnvironmentRelief =
  | IAutoMovieEnvironmentReliefPlane
  | IAutoMovieEnvironmentReliefNoise
  | IAutoMovieEnvironmentReliefShaped;
