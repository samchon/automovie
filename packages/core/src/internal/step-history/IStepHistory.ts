/**
 * How a fixed-step simulation keeps earlier states for random access.
 *
 * A read replays at most `stride - 1` steps from the nearest kept state. No
 * state is interpolated, so every read equals a replay from step zero.
 */
export interface IStepHistory {
  /**
   * The last step of the interval that keeps states.
   *
   * @default The domain's step budget.
   */
  steps?: number;

  /**
   * Steps between kept states, a positive integer. Preparation refuses a stride
   * whose states exceed `bytes`.
   *
   * @default The smallest stride whose states fit `bytes`.
   */
  stride?: number;

  /**
   * The most bytes the kept states may take. Storage is allocated only as the
   * states are reached. Zero keeps none.
   *
   * @default STEP_HISTORY_BYTES
   */
  bytes?: number;
}
