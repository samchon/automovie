import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionFrameTarget } from "../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionContactFreedom } from "./IAutoMovieMotionContactFreedom";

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
   * A frame whose direction `normal` names instead, read at each second the
   * goal is held: a surface's normal, or the world's up for a held prop that
   * may only turn about the vertical. The goal's rotation lays the hand, so the
   * turn it frees is about that direction as the goal holds it. `normal` is in
   * the hand's or foot's rest frame when absent.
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
