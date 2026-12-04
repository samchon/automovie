import type { IAutoMovieHumanTrunkFeatureFrame, IAutoMovieHumanTrunkReliefNet, IAutoMovieLoftRelief } from "@automovie/interface";
import { AutoMovieHumanTrunkReliefNet } from "../../../generation/AutoMovieHumanTrunkReliefNet";
import { AutoMovieHumanUmbilicalProfile } from "../../../generation/AutoMovieHumanUmbilicalProfile";

import { feature } from "./feature";

export function create(
  frame: IAutoMovieHumanTrunkFeatureFrame.IFrame,
  base: IAutoMovieHumanTrunkReliefNet.IBase,
  halfPhase: number,
): IAutoMovieLoftRelief {
  return AutoMovieHumanTrunkReliefNet.fromFeature(
    "trunk.umbilicus",
    feature(frame),
    {
      stations: {
        start: frame.origin[1] - AutoMovieHumanUmbilicalProfile.RADIUS,
        end: frame.origin[1] + AutoMovieHumanUmbilicalProfile.RADIUS,
      },
      phases: {
        start: 2 * Math.PI - halfPhase,
        end: 2 * Math.PI + halfPhase,
      },
      apex: { station: 0.5, phase: 0.5 },
    },
    base,
  );
}
