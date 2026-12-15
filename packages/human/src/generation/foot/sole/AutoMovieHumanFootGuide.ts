import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootGuide,
  IAutoMovieHumanFootWebLine,
} from "@automovie/interface";

import { humanFootGuideAt } from "../../../internal/foot/foot-guide/humanFootGuideAt";
import { humanFootGuideFanned } from "../../../internal/foot/foot-guide/humanFootGuideFanned";
import { humanFootGuideOf } from "../../../internal/foot/foot-guide/humanFootGuideOf";

/**
 * One guide curve of the body, built from its landmarks' knots: the shared
 * rule that turns a list of world points, from the toes back and up to the
 * ankle ring, into a curve the section planes read.
 *
 * The guide is parametrised by the fan's own station: each knot is read as its
 * plane's station and its place in that plane, and the place is the natural
 * cubic spline of the station through the knots' places smoothed to their own
 * scatter (`AutoMovieHumanFootGuideSmoothing`; the shared C2 rule,
 * `AutoMovieCoreSeamStation`). So the guide meets every plane once by
 * construction, through the yaw fan, the hand-over and the turn alike, and its
 * place in the planes is C2; a guide over chord length climbed within a few
 * planes where it joined a vertical cut's low extreme to a horizontal cut's
 * high one, and kinked the pieces it bounds. Each guide's own landmarks (which
 * knots, read how) live in its own file.
 */
export namespace AutoMovieHumanFootGuide {
  /**
   * World points of knots read in the fan's own planes.
   *
   * A height scales with the foot's length in the yaw fan and with the
   * malleolus at the ankle ring, handed over by a smoothstep across the turn
   * (from the square plane's share of the stations to the ring), so no
   * person's knots fall out of order where a length-scaled and a
   * malleolus-scaled height would disagree.
   *
   * @param frame The foot's frame.
   * @param line The web line.
   * @param knots The knots.
   */
  export function fanned(
    frame: IAutoMovieHumanFootFrame.IFrame,
    line: IAutoMovieHumanFootWebLine.IWebLine,
    knots: readonly IAutoMovieHumanFootGuide.IFanKnot[],
  ): AutoMovieVector3Tuple[] {
    return humanFootGuideFanned(frame, line, knots);
  }

  /**
   * A guide through world knots.
   *
   * @param frame The foot's frame; the last knot is put on its ankle ring.
   * @param line The web line.
   * @param knots World points from the toes back and up to the ring, at least two.
   */
  export function of(
    frame: IAutoMovieHumanFootFrame.IFrame,
    line: IAutoMovieHumanFootWebLine.IWebLine,
    knots: readonly AutoMovieVector3Tuple[],
  ): IAutoMovieHumanFootGuide.IGuide {
    return humanFootGuideOf(frame, line, knots);
  }

  /** A guide's point in the plane at a station. */
  export function at(
    g: IAutoMovieHumanFootGuide.IGuide,
    line: IAutoMovieHumanFootWebLine.IWebLine,
    station: number,
  ): AutoMovieVector3Tuple {
    return humanFootGuideAt(g, line, station);
  }
}
