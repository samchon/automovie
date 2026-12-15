import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootFrame,
} from "@automovie/interface";

import { HUMAN_FOOT_HEEL_CORNER_HALF } from "../../../internal/foot/foot-heel-corner/HUMAN_FOOT_HEEL_CORNER_HALF";
import { humanFootHeelCornerHeight } from "../../../internal/foot/foot-heel-corner/humanFootHeelCornerHeight";
import { humanFootHeelCornerKnots } from "../../../internal/foot/foot-heel-corner/humanFootHeelCornerKnots";

/**
 * The heel's posterior corner: where the plantar contact's two edges leave the
 * floor and run round to the rearmost point of the heel, half a sector breadth
 * either side of the midline. Own centre: the calcaneal tuberosity's rearmost
 * point; the corner is a quarter ellipse in its own plane, from the contact's
 * rear end (on the floor, `END` foot lengths in front of the rearmost point)
 * up to the rearmost point (`HEIGHT` foot lengths over the floor): the exact
 * plane cuts read an exponent of 1.8 to 2.0 on every reference. Behind it the
 * edges continue up the Achilles (`AutoMovieHumanFootAchilles`). Every number
 * is a reference median over f1, f2, m1 and m2 awaiting a published value.
 */
export namespace AutoMovieHumanFootHeelCorner {
  /**
   * Half the breadth of the plantar sector behind the heel's contact, foot
   * breadths: half the contact's breadth where it closes (0.33 to 0.58 at
   * 0.075 of the length). Reference median.
   */
  export const HALF = HUMAN_FOOT_HEEL_CORNER_HALF;

  /**
   * The edge's knots from the contact's rear end round the corner.
   *
   * @param frame The foot's frame.
   * @param side -1 for the medial edge, 1 for the lateral.
   */
  export function knots(
    frame: IAutoMovieHumanFootFrame.IFrame,
    side: -1 | 1,
  ): AutoMovieVector3Tuple[] {
    return humanFootHeelCornerKnots(frame, side);
  }

  /**
   * The corner's height over the floor, mm: the height the edges rise to at
   * the rearmost point, over which their tangent and curvature hand over from
   * the floor's to the neighbours'.
   *
   * @param frame The foot's frame.
   */
  export function height(frame: IAutoMovieHumanFootFrame.IFrame): number {
    return humanFootHeelCornerHeight(frame);
  }
}
