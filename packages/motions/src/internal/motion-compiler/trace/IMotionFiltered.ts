import type { IMotionExecution } from "./IMotionExecution";

/** Only a located warning outside the inclusive window is suppressed. */
export interface IMotionFiltered extends IMotionExecution {
  readonly type: "filtered";
  /**
   * Original position before filtering.
   *
   * @minimum 0
   */
  readonly ordinal: number;
  readonly filmTime: number;
  readonly interval: readonly [number, number];
}
