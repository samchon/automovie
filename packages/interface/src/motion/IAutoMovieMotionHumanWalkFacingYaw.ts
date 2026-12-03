/** Facing a fixed heading throughout the walk. */
export interface IAutoMovieMotionHumanWalkFacingYaw {
  /** Discriminant of the fixed heading. */
  type: "yaw";

  /** Fixed heading in degrees about world +Y, zero toward +Z. */
  yaw: number;

  /** Never present: a fixed heading names no point. */
  toward?: never;

  /** Never present: a fixed heading takes no turn off a point. */
  turn?: never;
}
