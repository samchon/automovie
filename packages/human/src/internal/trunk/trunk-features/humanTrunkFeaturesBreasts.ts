import type {
  IAutoMovieHumanTrunkColumn,
  IAutoMovieHumanTrunkFeature,
  IAutoMovieHumanTrunkFeatures,
  IAutoMovieHumanTrunkReliefNet,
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
 * @param onSeat Receives the admitted wall coordinate in mm for path reads.
 * @returns The left and the right window.
 */
export function humanTrunkFeaturesBreasts(
  col: IAutoMovieHumanTrunkColumn.IColumn,
  sites: IAutoMovieHumanTrunkFeatures.ISites,
  onSeat?: (z: number) => void,
  wall?: readonly number[],
  base?: IAutoMovieHumanTrunkReliefNet.IBase,
): IAutoMovieLoftRelief[] {
  const s: IAutoMovieHumanTrunkSection = col.at(sites.bust);
  const controls: readonly number[] = wall ?? humanTrunkRingControls(s);

  const dome: IAutoMovieHumanTrunkFeature = humanTrunkFeaturesBreastDome(
    col,
    sites,
    controls,
  );
  const reliefs: IAutoMovieLoftRelief[] = humanBreastReliefCreate({
    dome,
    base: base ?? humanTrunkFeaturesBaseSurface(col),
    phaseOf: (z: number): number =>
      humanTrunkFeaturesPhaseAt(
        controls,
        "front",
        Math.min(s.width, Math.max(0, z)),
      ),
  });
  onSeat?.(dome.frame.origin[2]);
  return reliefs;
}
