import type { IAutoMovieMotionHumanOperand } from "./IAutoMovieMotionHumanOperand";

/**
 * A phase that lasts as long as a human operation needs.
 *
 * The compiler times the operation for the entered body, before the clock's
 * manner scales the phase. Without `start` and `end`, the phase spans the whole
 * operation. Name events the operation publishes to time one stretch of it.
 *
 * @example
 *   // Descend until the seat bears the body, then settle.
 *   const phases = [
 *     { name: "descent", length: { type: "operation", operation: sit, end: "seatContact" } },
 *     { name: "settling", length: { type: "operation", operation: sit, start: "seatContact" } },
 *   ];
 */
export interface IAutoMovieMotionHumanOperationLength {
  /** Time the phase from an operation. */
  readonly type: "operation";

  /**
   * The operation to time. Bind the same object as a part to share its
   * preparation.
   */
  readonly operation: IAutoMovieMotionHumanOperand;

  /** The operation's event that opens the phase; its start when absent. */
  readonly start?: string;

  /** The operation's event that closes the phase; its end when absent. */
  readonly end?: string;
}
