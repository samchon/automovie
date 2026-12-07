import type {
  IAutoMovieHumanTrunkColumn,
  IAutoMovieHumanTrunkFeatures,
  IAutoMovieHumanTrunkSection,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanGlutealReliefCreate } from "../gluteal-relief/humanGlutealReliefCreate";
import { humanTrunkRingControls } from "../trunk-ring/humanTrunkRingControls";
import { humanTrunkFeaturesBaseSurface } from "./humanTrunkFeaturesBaseSurface";
import { humanTrunkFeaturesGlutealDome } from "./humanTrunkFeaturesGlutealDome";
import { humanTrunkFeaturesPhaseAt } from "./humanTrunkFeaturesPhaseAt";

/**
 * The buttocks merged into the column.
 *
 * @param col The column.
 * @param sites The landmark heights and the buttock's projection.
 * @returns The left and the right window; none when the base already has the buttock's depth.
 */
export function humanTrunkFeaturesButtocks(
  col: IAutoMovieHumanTrunkColumn.IColumn,
  sites: IAutoMovieHumanTrunkFeatures.ISites,
): IAutoMovieLoftRelief[] {
  const s: IAutoMovieHumanTrunkSection = col.at(sites.buttock);
  const controls: number[] = humanTrunkRingControls(s);

  return humanGlutealReliefCreate({
    dome: humanTrunkFeaturesGlutealDome(col, sites),
    base: humanTrunkFeaturesBaseSurface(col),
    phaseOf: (z: number): number =>
      humanTrunkFeaturesPhaseAt(
        controls,
        "back",
        Math.min(0.97 * s.width, Math.max(0, z)),
      ),
  });
}
