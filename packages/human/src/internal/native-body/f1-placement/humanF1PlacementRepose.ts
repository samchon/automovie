import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicPose,
} from "@automovie/interface";

import type { IAutoMovieHumanF1Placement } from "../f1-contracts/IAutoMovieHumanF1Placement";
import { HUMAN_F1_PLACING_TABLE } from "../f1/HUMAN_F1_PLACING_TABLE";
import { reposeHumanPlacementFamily } from "../placement/reposeHumanPlacementFamily";
import { HUMAN_F1_PLACEMENT_REFERENCE } from "./HUMAN_F1_PLACEMENT_REFERENCE";

/**
 * Repose a stored F1 family onto target frames using the specimen-agnostic
 * `reposeHumanPlacementFamily` builder and F1's placing table preset.
 */
export function humanF1PlacementRepose(
  family: IAutoMovieHumanConicLoft.IFamily,
  at: IAutoMovieHumanF1Placement.IFrames = HUMAN_F1_PLACEMENT_REFERENCE,
  locals?: IAutoMovieHumanF1Placement.ILocals,
): IAutoMovieHumanConicPose.IReposeResult {
  return reposeHumanPlacementFamily(
    HUMAN_F1_PLACING_TABLE,
    family,
    HUMAN_F1_PLACEMENT_REFERENCE,
    at,
    locals,
  );
}
