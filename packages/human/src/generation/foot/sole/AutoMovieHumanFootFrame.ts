import type { IAutoMovieHumanFootFrame } from "@automovie/interface";

import { humanFootFrameOf } from "../../../internal/foot/foot-frame/humanFootFrameOf";

/**
 * The foot's own frame from its three dimensions: the one place a person's
 * foot length, foot breadth and lateral malleolus height enter, and the one
 * normalisation every other piece reads its landmarks in.
 *
 * Normalised foot coordinates (shared by every person): `a` along the foot
 * axis from the rearmost point of the heel, in foot lengths; `u` across it from
 * the forefoot's medial extreme (0) to its lateral extreme (1), in foot
 * breadths; heights over the floor in millimetres, given by the caller as a
 * share of the foot length or of the lateral malleolus height, whichever the
 * landmark's basis is. The ankle's centre stands at the origin of the plan
 * and the left lateral axis points toward +Z before rotation. Supply
 * ankleSite and yaw to register the ankle and the toe-out angle. Absent
 * values use the normalized prior site and a foot pointing straight ahead. Each
 * optional toe profile follows the frame to both pad and span readers.
 */
export namespace AutoMovieHumanFootFrame {
  /**
   * A foot's frame.
   *
   * @param d Dimensions in calibration millimetres, all positive.
   */
  export function of(
    d: IAutoMovieHumanFootFrame.IDimensions,
  ): IAutoMovieHumanFootFrame.IFrame {
    return humanFootFrameOf(d);
  }
}
