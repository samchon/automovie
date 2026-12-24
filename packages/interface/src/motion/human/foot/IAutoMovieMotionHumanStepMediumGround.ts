/**
 * Loose or slippery ground the feet sink into or slide on.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanStepMediumGround {
  /** The variant's tag. */
  type: "snow" | "sand" | "mud" | "ice";

  /** How deep a standing foot sinks, metres, 0 or more; 0 on ice. */
  depth: number;

  /** The static friction coefficient of the ground; unchecked when absent. */
  friction?: number;
}
