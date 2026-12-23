/**
 * Swing on an upright rope from its anchor and let go onto a landing.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanRopeSwing {
  /** Discriminant: a rope swing. */
  kind: "swing";

  /** Subject of the fixed rope prop. */
  rope: string;

  /** Id of its upright `bar` affordance. */
  line: string;

  /** Subject of the fixed prop landed on. */
  landing: string;

  /** Id of its level `surface` affordance. */
  surface: string;
}
