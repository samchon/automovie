import type { AutoMovieEngineMotionProfile as Profile } from "../../../motion/AutoMovieEngineMotionProfile";

export interface IMotionTransferSolution {
  end: number;
  minimum: number;
  maximum: number;
  direction: number;
  at: (seconds: number) => Profile.ITransferState;
}
