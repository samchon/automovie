import type { IAutoMovieMotionHumanSlot } from "../human/templates/interaction/IAutoMovieMotionHumanSlot";

/**
 * A claim on an entity site during the local phase window.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartClaim<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "claim";

  /** Arguments bound to the enclosing composition's clock. */
  readonly props: Omit<IAutoMovieMotionHumanSlot.IClaim<Instant>, "phases">;
}
