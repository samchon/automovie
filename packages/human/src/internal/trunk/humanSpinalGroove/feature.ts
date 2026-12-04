import type { IAutoMovieHumanTrunkFeature, IAutoMovieHumanTrunkFeatureFrame } from "@automovie/interface";
import { AutoMovieHumanSpinalProfile } from "../../../generation/AutoMovieHumanSpinalProfile";

export function feature(
  frame: IAutoMovieHumanTrunkFeatureFrame.IFrame,
  half: number,
): IAutoMovieHumanTrunkFeature {
  return {
    frame,
    height: (u: number, v: number): number =>
      AutoMovieHumanSpinalProfile.height(u, v, half),
    reach: {
      u: [
        -AutoMovieHumanSpinalProfile.RADIUS,
        AutoMovieHumanSpinalProfile.RADIUS,
      ],
      v: [-half, half],
    },
    apex: [0, 0],
  };
}
