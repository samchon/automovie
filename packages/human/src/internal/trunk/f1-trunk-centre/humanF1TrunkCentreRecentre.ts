import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicRecentre,
} from "@automovie/interface";

import type { AutoMovieHumanF1TrunkCentre } from "../../../generation/f1/AutoMovieHumanF1TrunkCentre";
import { HUMAN_F1_TRUNK_CENTRE_PARAMS } from "../../../generation/f1/HUMAN_F1_TRUNK_CENTRE_PARAMS";
import { HUMAN_F1_TRUNK } from "../../native-body/HUMAN_F1_TRUNK";
import { recentreHumanTrunkFamily } from "../../trunk-connections/trunk-centre/recentreHumanTrunkFamily";

/**
 * Re-express F1's trunk family about its centre line by delegating to
 * `recentreHumanTrunkFamily` with `HUMAN_F1_TRUNK_CENTRE_PARAMS`.
 */
export function humanF1TrunkCentreRecentre(
  family: IAutoMovieHumanConicLoft.IFamily = HUMAN_F1_TRUNK,
  origin?: IAutoMovieHumanConicRecentre.ILine,
): AutoMovieHumanF1TrunkCentre.IRecentred {
  return recentreHumanTrunkFamily(family, HUMAN_F1_TRUNK_CENTRE_PARAMS, origin);
}
