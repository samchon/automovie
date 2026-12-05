import type { IAutoMovieHumanTrunkFeature, IAutoMovieHumanTrunkFeatureFrame } from "@automovie/interface";
import { HUMAN_SPINAL_PROFILE_RADIUS } from "../spinal-profile/HUMAN_SPINAL_PROFILE_RADIUS";
import { humanSpinalProfileHeight } from "../spinal-profile/humanSpinalProfileHeight";

/**
 * The furrow as a feature.
 *
 * @param frame The spinal frame, centred at the furrow's middle.
 * @param half Half length of the furrow along it, mm.
 * @returns The furrow as a height field.
 */
export function humanSpinalGrooveFeature(
  frame: IAutoMovieHumanTrunkFeatureFrame.IFrame,
  half: number,
): IAutoMovieHumanTrunkFeature {
  return {
    frame,
    height: (u: number, v: number): number =>
      humanSpinalProfileHeight(u, v, half),
    reach: {
      u: [
        -HUMAN_SPINAL_PROFILE_RADIUS,
        HUMAN_SPINAL_PROFILE_RADIUS,
      ],
      v: [-half, half],
    },
    apex: [0, 0],
  };
}
