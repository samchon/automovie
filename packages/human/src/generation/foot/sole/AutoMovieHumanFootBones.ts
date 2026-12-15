import type {
  IAutoMovieHumanFootBones,
  IAutoMovieHumanFootFrame,
} from "@automovie/interface";

import { humanFootBonesOf } from "../../../internal/foot/foot-bones/humanFootBonesOf";

/**
 * The foot's anatomical centres from its three dimensions, before any skin:
 * the ankle at the lateral malleolus height, the metatarsal heads
 * ({@link AutoMovieHumanFootHeads}), each toe's line and joints
 * ({@link AutoMovieHumanFootToeLines}, {@link AutoMovieHumanFootToeJoints}) and
 * the malleoli on their borders ({@link AutoMovieHumanFootColumn.centre}),
 * built in the left foot's
 * frame; the right foot's centres are its reflection.
 */
export namespace AutoMovieHumanFootBones {
  /**
   * A foot's centres.
   *
   * @param d Dimensions in calibration millimetres.
   * @param sign 1 for the left foot, -1 for the right's reflected centres.
   */
  export function of(
    d: IAutoMovieHumanFootFrame.IDimensions,
    sign: 1 | -1,
  ): IAutoMovieHumanFootBones.ICentres {
    return humanFootBonesOf(d, sign);
  }
}
