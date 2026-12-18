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
   * A second site of the same subject that the other hand uses at the same time,
   * such as a cart's two handles. The place suits both. One site when absent.
   */
  other?: string;

  /**
   * How the site is used: standing or kneeling in front of it, with the hand at
   * working height, or seated on it.
   */
  posture: "stand" | "seat" | "kneel";
}
