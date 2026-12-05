import type { IStaggerRecoveryStep } from "./IStaggerRecoveryStep";

/**
 * One foot's steps read by the second; each answer is a step's place among
 * the recovery's steps.
 */
export interface IStaggerRecoveryFoot {
  /**
   * The foot's steps, in order.
   */
  steps: readonly IStaggerRecoveryStep[];

  /**
   * The latest step that has started by a second: `start <= t`.
   *
   * @param t Seconds since the push.
   * @returns The step's place, or undefined when the foot has started none.
   */
  started: (t: number) => number | undefined;

  /**
   * The latest step that has landed by a second: `land <= t`.
   *
   * @param t Seconds since the push.
   * @returns The step's place, or undefined when the foot has landed none.
   */
  landed: (t: number) => number | undefined;

  /**
   * The step the foot swings through at a second: `start <= t && t < land`.
   *
   * @param t Seconds since the push.
   * @returns The step's place, or undefined when the foot is not swinging.
   */
  swinging: (t: number) => number | undefined;

  /**
   * The step that lands at a second.
   *
   * @param t Seconds since the push.
   * @returns The step's place, or undefined when none lands at `t`.
   */
  touching: (t: number) => number | undefined;
}
