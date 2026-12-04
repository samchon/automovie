import type { IAutoMovieHumanTrunkColumn, IAutoMovieHumanTrunkFeatureFrame, IAutoMovieHumanTrunkFeatures, IAutoMovieHumanTrunkReliefNet, IAutoMovieLoftContract, IAutoMovieLoftRelief } from "@automovie/interface";
import { AutoMovieHumanSpinalGroove } from "../../../generation/AutoMovieHumanSpinalGroove";
import { AutoMovieHumanSpinalProfile } from "../../../generation/AutoMovieHumanSpinalProfile";
import { AutoMovieHumanSternalNotch } from "../../../generation/AutoMovieHumanSternalNotch";
import { AutoMovieHumanSternalNotchProfile } from "../../../generation/AutoMovieHumanSternalNotchProfile";
import { AutoMovieHumanTrunkFeatureFrame } from "../../../generation/AutoMovieHumanTrunkFeatureFrame";
import { AutoMovieHumanTrunkRing } from "../../../generation/AutoMovieHumanTrunkRing";
import { AutoMovieHumanUmbilicalProfile } from "../../../generation/AutoMovieHumanUmbilicalProfile";
import { AutoMovieHumanUmbilicus } from "../../../generation/AutoMovieHumanUmbilicus";

import { baseSurface } from "./baseSurface";
import { guarded } from "./guarded";

export function midline(
  col: IAutoMovieHumanTrunkColumn.IColumn,
  sites: IAutoMovieHumanTrunkFeatures.ISites,
  diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [],
): IAutoMovieLoftRelief[] {
  function rate(y: number, index: number): number {
    return AutoMovieHumanTrunkRing.speeds(col.at(y))[index]!;
  }
  const base: IAutoMovieHumanTrunkReliefNet.IBase = baseSurface(col);
  const to: number = sites.axilla - 1;
  const middle: number = (sites.furrowFrom + to) / 2;
  const notch: IAutoMovieHumanTrunkFeatureFrame.IFrame =
    AutoMovieHumanSternalNotch.frame(
      sites.neck,
      (y: number): number => col.at(y).front,
    );

  return [
    ...guarded(
      "trunk.sternalNotch",
      SUBTRACTIVE,
      diagnostics,
      (): IAutoMovieLoftRelief[] => [
        AutoMovieHumanSternalNotch.create(
          notch,
          base,
          AutoMovieHumanSternalNotchProfile.HALF / rate(notch.origin[1], 0),
        ),
      ],
    ),
    ...guarded(
      "trunk.umbilicus",
      SUBTRACTIVE,
      diagnostics,
      (): IAutoMovieLoftRelief[] => [
        AutoMovieHumanUmbilicus.create(
          AutoMovieHumanTrunkFeatureFrame.midline(
            sites.omphalion,
            col.at(sites.omphalion).front,
            "front",
          ),
          base,
          AutoMovieHumanUmbilicalProfile.RADIUS / rate(sites.omphalion, 0),
        ),
      ],
    ),
    ...guarded(
      "trunk.spinalGroove",
      SUBTRACTIVE,
      diagnostics,
      (): IAutoMovieLoftRelief[] => [
        AutoMovieHumanSpinalGroove.create(
          AutoMovieHumanTrunkFeatureFrame.midline(
            middle,
            col.at(middle).back,
            "back",
          ),
          (to - sites.furrowFrom) / 2,
          base,
          AutoMovieHumanSpinalProfile.RADIUS / rate(sites.waist, 6),
        ),
      ],
    ),
  ];
}

/*
 * Construction level of a subtractive piece.
 */
const SUBTRACTIVE: number = 4;
