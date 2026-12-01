/** Swing on an upright rope from its anchor and let go onto a landing. */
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
