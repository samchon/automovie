import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootFrame,
} from "@automovie/interface";

import { humanFootAchillesKnots } from "../../../internal/foot/foot-achilles/humanFootAchillesKnots";

/**
 * The Achilles: the back of the heel above its posterior corner and the tendon
 * up to the ankle ring, along the midline behind the closed plantar contact,
 * where the contact's two edges run together half a sector breadth either side.
 * Own centre: the tendon's insertion on the calcaneus. Its knots are reference
 * medians, `[a, u, eta]` in foot lengths, foot breadths and lateral malleolus
 * heights, the last on the ring, awaiting a published value.
 */
export namespace AutoMovieHumanFootAchilles {
  /**
   * One edge's knots up the tendon.
   *
   * @param frame The foot's frame.
   * @param side -1 for the medial edge, 1 for the lateral.
   */
  export function knots(
    frame: IAutoMovieHumanFootFrame.IFrame,
    side: -1 | 1,
  ): AutoMovieVector3Tuple[] {
    return humanFootAchillesKnots(frame, side);
  }
}
