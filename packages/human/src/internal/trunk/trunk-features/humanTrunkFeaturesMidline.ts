import type {
  IAutoMovieHumanTrunkColumn,
  IAutoMovieHumanTrunkFeatureFrame,
  IAutoMovieHumanTrunkFeatures,
  IAutoMovieHumanTrunkReliefNet,
  IAutoMovieLoftContract,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { HUMAN_STERNAL_NOTCH_PROFILE_HALF } from "../../chest/sternal-notch-profile/HUMAN_STERNAL_NOTCH_PROFILE_HALF";
import { humanSternalNotchCreate } from "../../chest/sternal-notch/humanSternalNotchCreate";
import { humanSternalNotchFrame } from "../../chest/sternal-notch/humanSternalNotchFrame";
import { humanSpinalGrooveCreate } from "../spinal-groove/humanSpinalGrooveCreate";
import { HUMAN_SPINAL_PROFILE_RADIUS } from "../spinal-profile/HUMAN_SPINAL_PROFILE_RADIUS";
import { humanTrunkFeatureFrameMidline } from "../trunk-feature-frame/humanTrunkFeatureFrameMidline";
import { humanTrunkRingSpeeds } from "../trunk-ring/humanTrunkRingSpeeds";
import { HUMAN_UMBILICAL_PROFILE_RADIUS } from "../umbilical-profile/HUMAN_UMBILICAL_PROFILE_RADIUS";
import { humanUmbilicusCreate } from "../umbilicus/humanUmbilicusCreate";
import { humanTrunkFeaturesBaseSurface } from "./humanTrunkFeaturesBaseSurface";
import { humanTrunkFeaturesGuarded } from "./humanTrunkFeaturesGuarded";

/**
 * The umbilicus, the spinal furrow and the sternal notch.
 *
 * @param col The column.
 * @param sites The landmark heights.
 * @param diagnostics The list a broken carve is recorded in.
 * @returns The notch's window, the pit's and the furrow's.
 */
export function humanTrunkFeaturesMidline(
  col: IAutoMovieHumanTrunkColumn.IColumn,
  sites: IAutoMovieHumanTrunkFeatures.ISites,
  diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [],
): IAutoMovieLoftRelief[] {
  function rate(y: number, index: number): number {
    return humanTrunkRingSpeeds(col.at(y))[index]!;
  }
  const base: IAutoMovieHumanTrunkReliefNet.IBase = humanTrunkFeaturesBaseSurface(
    col,
  );
  const to: number = sites.axilla - 1;
  const middle: number = (sites.furrowFrom + to) / 2;
  const notch: IAutoMovieHumanTrunkFeatureFrame.IFrame =
    humanSternalNotchFrame(sites.neck, (y: number): number => col.at(y).front);

  return [
    ...humanTrunkFeaturesGuarded(
      "trunk.sternalNotch",
      SUBTRACTIVE,
      diagnostics,
      (): IAutoMovieLoftRelief[] => [
        humanSternalNotchCreate(
          notch,
          base,
          HUMAN_STERNAL_NOTCH_PROFILE_HALF / rate(notch.origin[1], 0),
        ),
      ],
    ),
    ...humanTrunkFeaturesGuarded(
      "trunk.umbilicus",
      SUBTRACTIVE,
      diagnostics,
      (): IAutoMovieLoftRelief[] => [
        humanUmbilicusCreate(
          humanTrunkFeatureFrameMidline(
            sites.omphalion,
            col.at(sites.omphalion).front,
            "front",
          ),
          base,
          HUMAN_UMBILICAL_PROFILE_RADIUS / rate(sites.omphalion, 0),
        ),
      ],
    ),
    ...humanTrunkFeaturesGuarded(
      "trunk.spinalGroove",
      SUBTRACTIVE,
      diagnostics,
      (): IAutoMovieLoftRelief[] => [
        humanSpinalGrooveCreate(
          humanTrunkFeatureFrameMidline(
            middle,
            col.at(middle).back,
            "back",
          ),
          (to - sites.furrowFrom) / 2,
          base,
          HUMAN_SPINAL_PROFILE_RADIUS / rate(sites.waist, 6),
        ),
      ],
    ),
  ];
}

/**
 * Construction level of a subtractive piece.
 */
const SUBTRACTIVE: number = 4;
