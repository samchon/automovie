import type { IAutoMovieHumanSegmentJoint } from "@automovie/interface";

import type {
  IAutoMovieHumanF1SegmentLengths,
} from "../../native-body/f1-contracts/IAutoMovieHumanF1SegmentLengths";
import { HUMAN_F1_SEGMENT_LENGTH_SPEC } from "../../native-body/f1/HUMAN_F1_SEGMENT_LENGTH_SPEC";
import { scaleHumanSegmentLengthChain } from "../../native-body/segment-lengths/scaleHumanSegmentLengthChain";
import { humanF1TrunkLengthCarry } from "../../trunk/f1-trunk-length/humanF1TrunkLengthCarry";
import { humanF1TrunkLengthOffset } from "../../trunk/f1-trunk-length/humanF1TrunkLengthOffset";
import { HUMAN_F1_SEGMENT_LENGTHS_F1 } from "./HUMAN_F1_SEGMENT_LENGTHS_F1";

/**
 * Scale F1's skeletal chain to a person's segment lengths by delegating to
 * `scaleHumanSegmentLengthChain` with `HUMAN_F1_SEGMENT_LENGTH_SPEC` and the
 * trunk covariation transport.
 */
export function humanF1SegmentLengthsChain(
  fields: IAutoMovieHumanF1SegmentLengths.IFields,
  base: readonly IAutoMovieHumanSegmentJoint[] = HUMAN_F1_SEGMENT_LENGTH_SPEC.chain,
): ReturnType<typeof scaleHumanSegmentLengthChain> {
  return scaleHumanSegmentLengthChain(
    fields,
    HUMAN_F1_SEGMENT_LENGTHS_F1,
    HUMAN_F1_SEGMENT_LENGTH_SPEC,
    base,
    humanF1TrunkLengthOffset,
    humanF1TrunkLengthCarry,
  );
}
