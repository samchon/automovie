import type { IAutoMovieMotionHumanWalkFoot } from "@automovie/interface";
import type { IStaggerRecoveryStep } from "./stagger-recover/IStaggerRecoveryStep";

export interface IStaggerDorsalSwing extends IAutoMovieMotionHumanWalkFoot.IScheduled {
  swing: NonNullable<IAutoMovieMotionHumanWalkFoot.IScheduled["swing"]>;
  /** The share of the whole step, including its initial foot rise. */
  ratio: number;
  step: IStaggerRecoveryStep;
  distance?: never;
}
