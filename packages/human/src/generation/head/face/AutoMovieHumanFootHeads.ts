import type {
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootHeads,
} from "@automovie/interface";

import { humanFootHeadsOf } from "../../../internal/head/foot-heads/humanFootHeadsOf";

/**
 * The metatarsal heads: the five joints the toes start from, and their mean,
 * the ball. The first head stands at ANSUR II's ball-of-foot length; the second
 * is Maestro's lead ahead of it and the other three stand behind it by his
 * cascade (millimetres of a foot of `CASCADE_FOOT`, scaled by the foot's
 * length); each head's across place and height are the prior's reference
 * medians.
 */
export namespace AutoMovieHumanFootHeads {
  /**
   * The heads of a foot.
   *
   * @param frame The foot's frame.
   */
  export function of(
    frame: IAutoMovieHumanFootFrame.IFrame,
  ): IAutoMovieHumanFootHeads.IHeads {
    return humanFootHeadsOf(frame);
  }
}
