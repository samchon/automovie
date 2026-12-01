/** The permitted depth is proved to hold over the whole interval. */
export interface IAutoMovieSweptCapsuleCollisionClear {
  /** A bound proves the permitted depth holds over every elementary interval. */
  success: true;

  /** Discriminant of the proved clearance. */
  type: "clear";
  /** Whether every participating capsule describes the actual displayed solid. */
  basis: "displayed" | "proxy";
  /** Intervals examined. */
  compared: number;
}
