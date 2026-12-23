/**
 * An airborne crossing over a shaped obstacle to the floor beyond it.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanCrossingJump {
  /** Discriminant: an airborne crossing of an obstacle. */
  kind: "jump";

  /** Subject of the fixed, shaped obstacle ahead. */
  obstacle: string;

  /**
   * Height above take-off in metres. Omission leaves the apex unconstrained.
   *
   * @exclusiveMinimum 0
   */
  apex?: number;
}
