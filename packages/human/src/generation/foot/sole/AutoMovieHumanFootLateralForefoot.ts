import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootWebLine,
} from "@automovie/interface";

import { humanFootLateralForefootKnots } from "../../../internal/foot/foot-lateral-forefoot/humanFootLateralForefootKnots";
import { humanFootLateralForefootRingHeight } from "../../../internal/foot/foot-lateral-forefoot/humanFootLateralForefootRingHeight";

/**
 * The lateral border over the forefoot: the fifth metatarsal's side from the web ring back to the cuboid, the greatest across point of each of the fan's own section planes from the web ring to half of the stations (shares 0 to 0.5). Own centre: the fifth metatarsal head; the border runs close to the floor here (3 to 6 percent of the foot's length).
 */
export namespace AutoMovieHumanFootLateralForefoot {
  /**
   * The region's knots as world points, front to back, read in the fan's own
   * planes (AutoMovieHumanFootGuide.fanned).
   *
   * @param frame The foot's frame.
   * @param line The web line.
   */
  export function knots(
    frame: IAutoMovieHumanFootFrame.IFrame,
    line: IAutoMovieHumanFootWebLine.IWebLine,
  ): AutoMovieVector3Tuple[] {
    return humanFootLateralForefootKnots(frame, line);
  }

  /** The border's height over the floor at the web ring (the region's first knot), foot lengths. */
  export function ringHeight(): number {
    return humanFootLateralForefootRingHeight();
  }
}
