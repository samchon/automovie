/**
 * A phase whose length scales with the performer's size by dynamic
 * similarity: `seconds × sqrt(measure / reference)`, so a larger body moves
 * slower in the same proportion (Froude scaling, Alexander 1984).
 *
 * @todo Not implemented: phases given a scaled length throw until its body
 *   lands.
 */
export interface IAutoMovieMotionHumanPhasesScaled {
  /** The variant's tag. */
  type: "scaled";

  /** The length at the reference size, seconds, 0 or more. */
  seconds: number;

  /** The body measure that scales it. */
  by: "hipHeight" | "legLength" | "stature";

  /** The measure's reference value, metres, positive. */
  reference: number;
}
