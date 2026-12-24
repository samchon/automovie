import type { IAutoMovieMotionHumanHand } from "../human/hand/IAutoMovieMotionHumanHand";

/**
 * Close the digits on a site and optionally open them again.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartHandClose<
  Instant extends string = string,
> {
  /** Bind the native operation on the reached action. */
  readonly type: "handClose";

  /**
   * Open toward these joint angles before closing, at the bound body's
   * preshape peak. Supply either this aperture or the native open option.
   */
  readonly approach?: {
    /** Instant when the fingers begin opening. */
    readonly start: Instant;

    /** Clinical joint angles in degrees, read after the opening instant. */
    readonly joints: IAutoMovieMotionHumanHand.IAperture["joints"];
  };

  /** Suppress this closure's events when another hand owns the joint event. */
  readonly events?: "none";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanHand.IClose<Instant>, "phases">;
}
