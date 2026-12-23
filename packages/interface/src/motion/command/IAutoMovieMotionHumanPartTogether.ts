import type { IAutoMovieMotionHumanOperand } from "./IAutoMovieMotionHumanOperand";

/**
 * Operations that must hold at the same time, solved as one problem.
 *
 * Use it when two outcomes share a joint or an object: two hands on one box, or
 * a hand and a planted foot that share the pelvis. Parts stated separately are
 * solved in order, and a later one cannot move an earlier one.
 *
 * @example
 *   // Both hands take the box while the trunk stays clear of the table.
 *   const lift = {
 *     type: "together",
 *     parts: [
 *       { type: "gripOn", props: left },
 *       { type: "gripOn", props: right },
 *       { type: "keepClear", props: clear },
 *     ],
 *   };
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartTogether<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "together";

  /**
   * The operations that hold together.
   *
   * @minItems 2
   */
  readonly parts: readonly IAutoMovieMotionHumanOperand<Instant>[];
}
