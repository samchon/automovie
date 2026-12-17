import type { IAutoMovieMotionHumanTrunk } from "../human/body/IAutoMovieMotionHumanTrunk";

/** Lower the body into a crouched stance on the action clock. */
export interface IAutoMovieMotionHumanPartTrunkCrouch<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "trunkCrouch";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanTrunk.ICrouch<Instant>, "phases">;
}
