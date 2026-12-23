import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/**
 * Facing toward a world point, read at each footprint.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanWalkFacingToward {
  /** Discriminant of the facing toward a point. */
  type: "toward";

  /** Never present: a facing toward a point names no fixed heading. */
  yaw?: never;

  /** World-space point, metres, toward which the walking body faces. */
  toward: IAutoMovieVector3;

  /**
   * Additional yaw in degrees relative to the direction toward the point;
   * zero when omitted.
   */
  turn?: number;
}
