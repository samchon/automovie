import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";
import type { IAutoMovieMotionHumanBrace } from "../human/balance/IAutoMovieMotionHumanBrace";

/**
 * Fit a braced stance against an anticipated contact on the action clock.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartBrace<
  Instant extends string = string,
> {
  /** Fit only once the entry and the action clock are available. */
  readonly type: "brace";

  /** Stance and optional contact pads in the enclosing action. */
  readonly props: Omit<IAutoMovieMotionHumanBase.IBrace<Instant>, "phases">;

  /** Live target and balance requests, read after the set instant is admitted. */
  readonly anticipation: Pick<IAutoMovieMotionHumanBrace.IParams, "target" | "balance">;
}
