/**
 * How one face carries an expression, a passing trace and speech at once.
 *
 * The tiers stack from the resting mood through the action's expression and
 * passing traces to speech, and the lids close over all of them.
 *
 * @todo Waits for the engine to drive the scalar channels that a model
 *   declares. Then those channels, and a table from sound to their weights,
 *   replace this type.
 */
export interface IAutoMovieMotionFacialMixPolicy {
  /**
   * How much of the mouth, the jaw and the tongue speech takes while a sound is
   * spoken. At 1 the visemes stand as they are; at 0 speech moves no lip.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly speechMouthAuthority: number;

  /**
   * How much of an expression stays on the lower face while speech runs. The
   * upper face always keeps the whole expression.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly emotionCarryThrough: number;

  /**
   * How a passing trace joins the weight beneath it, `a` over `b`.
   *
   * - `additive`: `1 - (1 - a)(1 - b)`, which never passes 1.
   * - `max`: the greater of the two.
   * - `override`: the trace alone, as far as it shows.
   */
  readonly blendMode: "additive" | "max" | "override";
}
