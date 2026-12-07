import type {
  IAutoMovieHumanTrunkColumn,
  IAutoMovieHumanTrunkFeatures,
  IAutoMovieHumanTrunkSection,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanBreastReliefCreate } from "../../chest/breast-relief/humanBreastReliefCreate";
import { humanTrunkRingControls } from "../trunk-ring/humanTrunkRingControls";
import { humanTrunkFeaturesBaseSurface } from "./humanTrunkFeaturesBaseSurface";
import { humanTrunkFeaturesBreastDome } from "./humanTrunkFeaturesBreastDome";
import { humanTrunkFeaturesPhaseAt } from "./humanTrunkFeaturesPhaseAt";

/**
 * The breasts merged into the column.
 *
 * @param col The column.
 * @param sites The landmark heights and tapes.
 * @returns The left and the right window.
 */
export function humanTrunkFeaturesBreasts(
  col: IAutoMovieHumanTrunkColumn.IColumn,
  sites: IAutoMovieHumanTrunkFeatures.ISites,
): IAutoMovieLoftRelief[] {
  const s: IAutoMovieHumanTrunkSection = col.at(sites.bust);
  const controls: number[] = humanTrunkRingControls(s);

  return humanBreastReliefCreate({
    dome: humanTrunkFeaturesBreastDome(col, sites),
    base: humanTrunkFeaturesBaseSurface(col),
    phaseOf: (z: number): number =>
      humanTrunkFeaturesPhaseAt(
        controls,
        "front",
        Math.min(0.97 * s.width, Math.max(0, z)),
      ),
  });
}
