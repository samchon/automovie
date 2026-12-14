import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/** The completed fixed grid's knots, states and endpoint derivatives. */
export interface IMotionTrajectoryFixedSamples {
  /** First second on the integration clock. */
  start: number;

  /** Final second, including an early event stop. */
  end: number;

  /** Nominal step in seconds. */
  h: number;

  /** Retained knot times in seconds. */
  times: number[];

  /** Vector states at the knots. */
  xs: number[][];

  /** Orientations at the knots, or null for a vector-only trajectory. */
  qs: (IAutoMovieQuaternion | null)[];

  /** Vector and body-frame angular rates at the knots. */
  ks: IAutoMovieIntegrateMotionTrajectory.IRate[];

  /** Whether the trajectory includes an orientation. */
  oriented: boolean;
}
