/**
 * A stilt walk's steps.
 */
export interface IStiltWalkPacing {
  /**
   * The natural step, `STEP` hip heights, metres.
   */
  step: number;

  /**
   * The steps, at least two, enough to cover the way by default.
   */
  steps: number;

  /**
   * Each stride, metres.
   */
  stride: number;

  /**
   * The walk's seconds: a `PERIOD` a step and half of one to settle.
   */
  duration: number;
}
