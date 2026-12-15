import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootWebLine,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { humanFootFanPlane } from "../../../internal/foot/foot-fan/humanFootFanPlane";
import { humanFootFanStation } from "../../../internal/foot/foot-fan/humanFootFanStation";

/**
 * The body's section planes from the web line: the yaw fan, the turn fan and
 * their hand-over, and the inverse (the station of the plane through a point).
 *
 * The yaw's rate and the turn's are handed over across a window about the
 * square plane by the quintic smoothstep `S`, so the plane's frame is C2 in
 * the station (a switch at the square plane turned the planes' rotation axis
 * through a right angle there, and every constant-phase line kinked):
 *
 * ```text
 * phi'   = -yaw / square (1 - S),   theta' = S / turnLever
 * ```
 *
 * The window is symmetric and `S` integrates to half of it, so outside the
 * window both angles are the switch's own and the ring stays where it was. The
 * rotation axis inside the window, `|phi'| y - theta' lateral`, points up and
 * medially from the shared point, above the foot, so the planes still meet
 * only outside it.
 */
export namespace AutoMovieHumanFootFan {
  /** The plane at a station. */
  export function plane(
    line: IAutoMovieHumanFootWebLine.IWebLine,
    station: number,
  ): IAutoMovieLoftSectionFrame {
    return humanFootFanPlane(line, station);
  }

  /** The station of the plane through a point. */
  export function station(
    line: IAutoMovieHumanFootWebLine.IWebLine,
    p: AutoMovieVector3Tuple,
  ): number {
    return humanFootFanStation(line, p);
  }
}
