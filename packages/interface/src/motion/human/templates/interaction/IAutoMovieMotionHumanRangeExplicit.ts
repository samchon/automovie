/** Explicit degrees with where they come from. */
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
