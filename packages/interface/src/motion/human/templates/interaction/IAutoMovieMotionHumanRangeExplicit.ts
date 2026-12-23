/**
 * Explicit degrees with where they come from.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanRangeExplicit {
  /** Discriminant of the explicit degrees. */
  type: "explicit";

  /** Never present: explicit degrees name no level. */
  level?: never;

  /** Never present: explicit degrees take no scale. */
  scale?: never;

  /**
   * The magnitude, degrees; not negative, since the motion gives the sign.
   *
   * @minimum 0
   */
  degrees: number;

  /** A citation, or `provisional: <capture case name>`. */
  source: string;
}
