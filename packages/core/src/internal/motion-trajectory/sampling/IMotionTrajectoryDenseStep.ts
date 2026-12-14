import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One accepted adaptive step's continuous extension. */
export interface IMotionTrajectoryDenseStep {
  /** Start second. */
  time: number;

  /** Step duration in seconds. */
  h: number;

  /** Vector state at the start. */
  x: number[];

  /** Four quartic or five paired-quintic coefficients per vector component. */
  terms: number[][];

  /** Start orientation, or null for a vector-only trajectory. */
  q: IAutoMovieQuaternion | null;

  /** Four quartic or five paired-quintic body rotation-vector coefficients. */
  turns: IAutoMovieVector3[];
}
