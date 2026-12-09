import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicRecentre,
} from "@automovie/interface";

import { HUMAN_F1_TRUNK_CENTRE_PARAMS } from "../../../generation/f1/HUMAN_F1_TRUNK_CENTRE_PARAMS";
import { HUMAN_F1_TRUNK } from "../../native-body/HUMAN_F1_TRUNK";
import { buildHumanTrunkCentreLine } from "../../trunk-connections/trunk-centre/buildHumanTrunkCentreLine";

/**
 * Compute F1's trunk centre line by delegating to `buildHumanTrunkCentreLine`
 * with `HUMAN_F1_TRUNK` and `HUMAN_F1_TRUNK_CENTRE_PARAMS` as defaults.
 */
export function humanF1TrunkCentreLine(
  family: IAutoMovieHumanConicLoft.IFamily = HUMAN_F1_TRUNK,
  share: number = HUMAN_F1_TRUNK_CENTRE_PARAMS.scaleShare,
): IAutoMovieHumanConicRecentre.ILine {
  return buildHumanTrunkCentreLine(family, {
    ...HUMAN_F1_TRUNK_CENTRE_PARAMS,
    scaleShare: share,
  });
}
