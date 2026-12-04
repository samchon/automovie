import type { IAutoMovieHumanTrunkFeature, IAutoMovieHumanTrunkFeatureFrame } from "@automovie/interface";
import { AutoMovieHumanSternalNotchProfile } from "../../../generation/AutoMovieHumanSternalNotchProfile";

export function feature(
  at: IAutoMovieHumanTrunkFeatureFrame.IFrame,
): IAutoMovieHumanTrunkFeature {
  return {
    frame: at,
    height: (u: number, v: number): number =>
      AutoMovieHumanSternalNotchProfile.height(u, v),
    reach: {
      u: [
        -AutoMovieHumanSternalNotchProfile.HALF,
        AutoMovieHumanSternalNotchProfile.HALF,
      ],
      v: [
        -AutoMovieHumanSternalNotchProfile.LOWER,
        AutoMovieHumanSternalNotchProfile.UPPER,
      ],
    },
    apex: [0, 0],
  };
}
