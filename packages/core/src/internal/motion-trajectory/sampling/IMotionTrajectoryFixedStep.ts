import type {
  IAutoMovieMotionTrajectoryInterval,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/** A retained fixed interval and its prepared readers. */
export interface IMotionTrajectoryFixedStep {
  /** The interval's knots, states and endpoint rates. */
  data: IAutoMovieMotionTrajectoryInterval;

  /** The state components `[offset, offset + width)` at a second. */
  at: (t: number, offset: number, width: number) => number[];

  /** The orientation at a second, for an oriented trajectory. */
  orientation?: (t: number) => IAutoMovieQuaternion | null;
}
