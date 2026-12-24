/**
 * A support that throws an arriving body back up, such as a trampoline.
 *
 * Bind the same launch to every push and flight of a bout. Each flight rises by
 * `push` above the share of the height it fell from, and no higher than `apex`.
 * A body that starts standing on the support rises by `push` alone.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanFlightRebound {
  /** The variant's tag. */
  type: "rebound";

  /**
   * The share of the arrival's energy the support and the legs return.
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  keep: number;

  /**
   * The metres of apex the legs add at each contact.
   *
   * @exclusiveMinimum 0
   */
  push: number;

  /**
   * The highest apex, metres above the support at rest, at most
   * `push / (1 - keep)`.
   *
   * @exclusiveMinimum 0
   */
  apex: number;
}
