import type { MotionTrace } from "./MotionTrace";

/** One traced schedule binding, scoped to the lifetime of a performance. */
export interface IMotionScheduleBinding {
  readonly trace: MotionTrace;
  /** @minimum 0 */
  readonly root: number;
  readonly generation: number;
  /**
   * Reconciliation pass, starting at zero.
   *
   * @minimum 0
   */
  readonly pass?: number;
}
