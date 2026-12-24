import type { IAutoMovieMotionFrameTargetProportional } from "../../../frame/IAutoMovieMotionFrameTargetProportional";
import type { IAutoMovieMotionFrameTargetSite } from "../../../frame/IAutoMovieMotionFrameTargetSite";
import type { IAutoMovieMotionHumanPhasesDefault } from "../../timing/IAutoMovieMotionHumanPhasesDefault";
import type { IAutoMovieMotionHumanTrace } from "./IAutoMovieMotionHumanTrace";

/**
 * A circle in the frame's XZ plane, about its origin.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanTraceCircle {
  /** The variant's tag: `circle`. */
  type: "circle";
  /**
   * The radius, metres, half a site's aperture read at the path's start
   * (a pot's rim), or a length in proportion to the performer's body.
   */
  radius:
    | number
    | IAutoMovieMotionHumanTrace.IRadius
    | Omit<IAutoMovieMotionFrameTargetProportional.IDistance, "from">;
  /**
   * Where the circle starts: the point nearest the performer, or an angle in
   * degrees from the frame's +X toward +Z; `near` when absent.
   */
  start?: "near" | number;
  /**
   * How many times the circle is gone round, a whole number other than zero, or
   * a default the compiler reads (circles wiped on a table, a pot stirred);
   * once when absent. A positive number goes from the frame's +X toward +Z, a
   * negative one the other way in the same time.
   *
   * @multipleOf 1
   */
  turns?: number | IAutoMovieMotionHumanPhasesDefault;
  /**
   * Optional vessel opening site above the circle's plane (such as a pot's
   * `rim`), distinct from `radius`: a held tool's shaft must enter through and
   * clear this opening over the swept circle. The compiler reads the opening's
   * measured aperture and normal together with the held shaft, derives a
   * rim-clearing attitude, and refuses insufficient geometry or clearance.
   */
  opening?: IAutoMovieMotionFrameTargetSite;
}
