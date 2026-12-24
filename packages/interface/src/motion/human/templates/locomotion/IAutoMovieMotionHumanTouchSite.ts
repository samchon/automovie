import type { IAutoMovieMotionHumanTarget } from "../interaction/IAutoMovieMotionHumanTarget";
import type { IAutoMovieMotionHumanTouchSiteSite } from "./IAutoMovieMotionHumanTouchSiteSite";

/**
 * Where on a region a touch lands: a region is a patch of skin, not one point,
 * so a touch names a place on it. The place is stated by the author, drawn by
 * the seed, or chosen by a rule; on a prop's contact that has a length, it is a
 * share along that length (`along`, `span`).
 *
 * A place is an offset in the region's own surface: `up` along the surface
 * toward the head (the world's up laid into the surface) and `out` to the right
 * of someone facing the surface. On a level surface, where the world's up has
 * no direction in it, `up` is the world's forward.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanTouchSite {
  /**
   * A site on a region: an offset stated in metres, a place drawn by the seed
   * within a radius, or the place within a radius the rule chooses. `reach` is
   * the place nearest the touching arm's shoulder, the shortest reach (reach
   * rule).
   */
  export type ISite = IAutoMovieMotionHumanTouchSiteSite;

  /** A region's point and outward unit normal. */
  export type IFrame = Pick<
    IAutoMovieMotionHumanTarget.IPlace,
    "point" | "normal"
  >;
}
