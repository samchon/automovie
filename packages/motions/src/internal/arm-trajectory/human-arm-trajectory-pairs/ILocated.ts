import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ILocatedOn } from "./ILocatedOn";

/**
 * A site where an iterate puts it: its point, normal and rotation, its
 * touched collider's distance, and the segment it rides on.
 */
export interface ILocated {
  /**
   * The site's world point.
   */
  point: IAutoMovieVector3;
  /** Contact already placed to choose a sliding point on this iterate. */
  pad?: IAutoMovieVector3;

  /**
   * The touched collider's outward normal at the point; none for a site on
   * nothing.
   */
  normal?: IAutoMovieVector3;

  /**
   * The hand's world rotation on the site; free when absent.
   */
  rotation?: IAutoMovieQuaternion;

  /**
   * The touched collider.
   */
  shape?: IAutoMovieMotionHumanArmGeometry.IShape;

  /**
   * The fixed site's prepared signed height in metres, when available.
   */
  height?: number;

  /**
   * A world point's signed distance to the touched collider, metres; zero
   * without a surface.
   */
  gap: (p: IAutoMovieVector3) => number;

  /**
   * The touched collider's world normal, the site's fallback without one, or
   * zero for a surface-free grip.
   */
  normalAt: (p: IAutoMovieVector3) => IAutoMovieVector3;

  /**
   * The other arm's segment the site rides on, and that segment's origin.
   */
  on?: ILocatedOn;
}
