import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1SegmentLengths,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { HUMAN_F1_SEGMENT_LENGTHS_F1 } from "../../calibration/f1-segment-lengths/HUMAN_F1_SEGMENT_LENGTHS_F1";
import { humanF1SegmentLengthsLocal } from "../../calibration/f1-segment-lengths/humanF1SegmentLengthsLocal";
import { HUMAN_F1_PLACING_CHAIN } from "../f1-placing/HUMAN_F1_PLACING_CHAIN";
import { prepareHumanAnchoredLocals } from "./prepareHumanAnchoredLocals";

/**
 * A stored point's local coordinates at a person: spread or scaled with its segment (`AutoMovieHumanF1SegmentLengths.local`), then, for
 * an anchored datum (`ANCHORS`), moved by its joint centre's own move in the frame they share. Any other datum of the thorax rides the
 * trunk's wall (`AutoMovieHumanF1TrunkLength.local`). At f1's lengths and chain the stored coordinates themselves are returned.
 */
export function humanF1CentresLocal(
  name: string,
  fields: IAutoMovieHumanF1SegmentLengths.IFields = HUMAN_F1_SEGMENT_LENGTHS_F1,
  chain: readonly IAutoMovieHumanSegmentJoint[] = HUMAN_F1_PLACING_CHAIN,
): AutoMovieVector3Tuple {
  return prepareHumanAnchoredLocals(
    chain,
    (key: string): AutoMovieVector3Tuple => humanF1SegmentLengthsLocal(fields, key),
  )(name);
}
