/**
 * A world coordinate axis.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanFitGoalsCardinalAxis {
  /** Discriminant of a world coordinate axis. */
  type: "axis";

  /** The world axis held. */
  axis: "x" | "y" | "z";

  /** Never present: a cardinal axis states no direction. */
  direction?: never;
}
