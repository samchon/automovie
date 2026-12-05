import type { ITapDanceStepsStrike } from "./ITapDanceStepsStrike";

/**
 * One step's strikes and its length in beats.
 */
export interface ITapDanceStepsStep {
  /**
   * The strikes in time order.
   */
  strikes: readonly ITapDanceStepsStrike[];

  /**
   * Its length in beats.
   */
  beats: number;
}
