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
 * (ANSUR II's ankle place, `AutoMovieHumanFootPrior.PRIOR.ankle`), and the
 * foot axis is turned out of forward by the prior's yaw (reference median),
 * the left foot lateral toward +Z.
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
