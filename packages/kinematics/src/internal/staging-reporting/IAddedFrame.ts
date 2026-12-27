import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";

/** A frame that an addition moves, with the way and the turn that it adds. */
export interface IAddedFrame {
  /** Number of the addition. */
  readonly addition: number;

  /** Number of the target in its list. */
  readonly target: number;

  /** Declared seconds within the motion, including any early cut. */
  readonly interval: IAutoMovieMotionInterval;

  /** Own goals. When absent the producer records the joint goal under the first addition. */
  readonly wanted: readonly AutoMovieKinematicsBaseChecking.IWanted[];

  readonly frame: IAutoMovieResolvedFrame;

  /** The frame in whose axes the addition is stated. */
  readonly seen: IAutoMovieResolvedFrame;

  /** Metres. */
  readonly move: IAutoMovieStagedCurve;

  /** Rotation vector, degrees. */
  readonly turn: IAutoMovieStagedCurve;
}
