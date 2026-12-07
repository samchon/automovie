import type { AutoMovieEngineMotionProfile as Profile } from "../../../motion/AutoMovieEngineMotionProfile";

/** One constant-jerk section of a transfer, with the state at its start. */
export interface IMotionTransferKnot {
  start: number;
  end: number;
  jerk: number;
  state: Profile.ITransferState;
}
