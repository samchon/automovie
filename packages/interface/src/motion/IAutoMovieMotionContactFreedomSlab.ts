import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieMotionContactFreedom } from "./IAutoMovieMotionContactFreedom";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";

/**
 * A flat face on a plane (a palm pressed on a table or a wall, a phone's
 * screen on the ear, a sole on a pedal): free to spin about the plane's
 * normal, the whole way round, or within {@link turn} when given. The
 * contact stays on the site.
 *
 * Use it wherever the face's spin on the plane reads as natural. For a
 * curved surface, use {@link IAutoMovieMotionContactFreedomSphere}.
 */
export interface IAutoMovieMotionContactFreedomSlab {
  /** The variant's tag. */
  type: "slab";

  /** The face's outward normal at the contact, pointing into the plane. */
  normal: IAutoMovieVector3;

  /**
   * A frame whose axis `normal` names instead, read at the contact: a held
   * prop's face as it sits in the hand. `normal` is in the hand's or foot's
   * rest frame when absent.
   *
   * @todo Not implemented: a contact that gives it is read as if absent.
   */
  of?: IAutoMovieMotionFrameTarget;

  /**
   * The spin about the normal the face may take from the site's, degrees,
   * `from` to `to`, read right-handed about {@link normal}: a phone's
   * screen turns only as far as the ear allows. Free the whole way round
   * when absent.
   */
  turn?: IAutoMovieMotionContactFreedom.ITurn;

  /**
   * The spin, degrees, within {@link turn}, that the fit starts from and
   * prefers among equally good ones: a foot resting heel down on a pedal
   * or a stirrup. It frees nothing more and holds nothing more; it only
   * orders the fit's search. The site's own turn, 0, when absent.
   */
  bias?: number;
}
