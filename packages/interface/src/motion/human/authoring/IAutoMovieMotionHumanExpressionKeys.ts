import type { IAutoMovieMotionHumanExpressionKey } from "./IAutoMovieMotionHumanExpressionKey";

/**
 * A face that passes through several expressions.
 *
 * Every channel runs through its keys on its own minimum-jerk curve and never
 * overshoots them. Outside the keys nothing is shown, so the first and the last
 * key weigh 0, except at the first and the last instant of the performance.
 *
 * @template Instant The instants the enclosing action names.
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanExpressionKeys<
  Instant extends string = string,
> {
  /** The variant's tag. */
  readonly type: "keys";

  /**
   * The keys in time order, at distinct instants.
   *
   * @minItems 2
   */
  readonly keys: readonly IAutoMovieMotionHumanExpressionKey<Instant>[];
}
