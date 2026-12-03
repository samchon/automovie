/** A world coordinate axis. */
export interface IAutoMovieMotionHumanFitGoalsCardinalAxis {
  /** Discriminant of a world coordinate axis. */
  type: "axis";

  /** The world axis held. */
  axis: "x" | "y" | "z";

  /** Never present: a cardinal axis states no direction. */
  direction?: never;
}
