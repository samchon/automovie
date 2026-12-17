import type { IAutoMovieMotionHumanWarp } from "../human/timing/IAutoMovieMotionHumanWarp";

/**
 * Carry the whole motion of the parts beneath by its root, so it lands on a
 * target. Limbs a contact pins keep their contacts.
 */
export interface IAutoMovieMotionHumanPartWarpRoot<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "warpRoot";

  /** The target, the window and the axes to align. */
  readonly props: Omit<IAutoMovieMotionHumanWarp.IRoot<Instant>, "phases">;
}
