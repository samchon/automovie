import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IStaggerRecoveryPhase } from "./IStaggerRecoveryPhase";
import type { IStaggerRecoveryStep } from "./IStaggerRecoveryStep";

/**
 * The original prefix state snapshot/restore transfers between foot orders.
 */
export interface IStaggerRecoveryState {
  /**
   * The feet.
   */
  feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>;

  /**
   * The spans.
   */
  phases: IStaggerRecoveryPhase[];

  /**
   * The steps.
   */
  steps: IStaggerRecoveryStep[];

  /**
   * The travel.
   */
  s: IAutoMovieVector3;

  /**
   * The velocity.
   */
  v: IAutoMovieVector3;

  /**
   * The second.
   */
  t: number;
}
