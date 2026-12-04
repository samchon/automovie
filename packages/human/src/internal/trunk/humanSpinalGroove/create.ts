import type { IAutoMovieHumanTrunkFeatureFrame, IAutoMovieHumanTrunkReliefNet, IAutoMovieLoftRelief } from "@automovie/interface";
import { AutoMovieHumanTrunkReliefNet } from "../../../generation/AutoMovieHumanTrunkReliefNet";

import { feature } from "./feature";

export function create(
  frame: IAutoMovieHumanTrunkFeatureFrame.IFrame,
  half: number,
  base: IAutoMovieHumanTrunkReliefNet.IBase,
  halfPhase: number,
): IAutoMovieLoftRelief {
  return AutoMovieHumanTrunkReliefNet.fromFeature(
    "trunk.spinalGroove",
    feature(frame, half),
    {
      stations: {
        start: frame.origin[1] - half,
        end: frame.origin[1] + half,
      },
      phases: { start: Math.PI - halfPhase, end: Math.PI + halfPhase },
      apex: { station: 0.5, phase: 0.5 },
    },
    base,
  );
}
