import type { IAutoMovieLoftRelief } from "@automovie/interface";

import type {
  IAutoMovieHumanF1Placement,
} from "../../native-body/f1-contracts/IAutoMovieHumanF1Placement";
import { HUMAN_F1_PLACEMENT_REFERENCE } from "../../native-body/f1-placement/HUMAN_F1_PLACEMENT_REFERENCE";
import { HUMAN_F1_TRUNK_LENGTH_PARAMS } from "../../native-body/f1/HUMAN_F1_TRUNK_LENGTH_PARAMS";
import type { IHumanTrunkLengthParams } from "../../trunk-connections/trunk-length/IHumanTrunkLengthParams";
import { buildHumanNeckLengthReliefs } from "../../trunk-connections/trunk-length/buildHumanNeckLengthReliefs";
import type { IHumanF1TrunkLengthReading } from "./IHumanF1TrunkLengthReading";
import { humanF1TrunkLengthReading } from "./humanF1TrunkLengthReading";

/**
 * Build F1's oblique neck-length reliefs by delegating to
 * `buildHumanNeckLengthReliefs` with `HUMAN_F1_TRUNK_LENGTH_PARAMS` as default.
 */
export function humanF1TrunkLengthReliefs(
  frames: IAutoMovieHumanF1Placement.IFrames,
  params: IHumanTrunkLengthParams = HUMAN_F1_TRUNK_LENGTH_PARAMS,
): IAutoMovieLoftRelief[] {
  if (
    frames === HUMAN_F1_PLACEMENT_REFERENCE &&
    params === HUMAN_F1_TRUNK_LENGTH_PARAMS
  )
    return [];
  const read: IHumanF1TrunkLengthReading = humanF1TrunkLengthReading(
    frames,
    undefined,
    params,
  );
  return buildHumanNeckLengthReliefs(read.neck, read.tangent, params);
}
