import type { IAutoMovieHumanTrunkFeatureFrame, IAutoMovieHumanTrunkReliefNet, IAutoMovieLoftRelief } from "@automovie/interface";
import { AutoMovieHumanSternalNotchProfile } from "../../../generation/AutoMovieHumanSternalNotchProfile";
import { AutoMovieHumanTrunkReliefNet } from "../../../generation/AutoMovieHumanTrunkReliefNet";

import { feature } from "./feature";

export function create(
  at: IAutoMovieHumanTrunkFeatureFrame.IFrame,
  base: IAutoMovieHumanTrunkReliefNet.IBase,
  halfPhase: number,
): IAutoMovieLoftRelief {
  const y: number = at.origin[1];

  return AutoMovieHumanTrunkReliefNet.fromFeature(
    "trunk.sternalNotch",
    feature(at),
    {
      stations: {
        start: y - AutoMovieHumanSternalNotchProfile.LOWER,
        end: y + AutoMovieHumanSternalNotchProfile.UPPER,
      },
      phases: {
        start: 2 * Math.PI - halfPhase,
        end: 2 * Math.PI + halfPhase,
      },
      apex: {
        station:
          AutoMovieHumanSternalNotchProfile.LOWER /
          (AutoMovieHumanSternalNotchProfile.LOWER +
            AutoMovieHumanSternalNotchProfile.UPPER),
        phase: 0.5,
      },
    },
    base,
  );
}
