import type { AutoMovieCoreMotionProfile as Profile } from "../../../motion/evaluation/AutoMovieCoreMotionProfile";

export interface IMotionTransferSolution {
  end: number;
  minimum: number;
  maximum: number;
  direction: number;
  at: (seconds: number) => Profile.ITransferState;
}
