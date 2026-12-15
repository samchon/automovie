/** One least shoulder per arc, in the order of the shoulders. */
export interface IAutoMovieHumanConicSectionPerArcLeast {
  /** Discriminator of a per-arc bound. */
  type: "perArc";

  /** Least shoulder of each arc, each in `(0, 1)`. */
  shoulders: readonly number[];

  /** Absent: a per-arc bound lists its shoulders. */
  shoulder?: never;
}
