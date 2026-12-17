/**
 * The root's place and heading where the acting performer uses a site, fitted to
 * their own proportions.
 */
export interface IAutoMovieMotionFrameTargetStation {
  /** The variant. */
  type: "station";

  /** The subject that owns the site. */
  entity: string;

  /** The site id. */
  site: string;

  /**
   * How the site is used: standing or kneeling in front of it, with the hand at
   * working height, or seated on it.
   */
  posture: "stand" | "seat" | "kneel";
}
