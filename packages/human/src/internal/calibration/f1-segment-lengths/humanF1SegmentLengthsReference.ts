
import type {
  IAutoMovieHumanF1SegmentLengths,
} from "../../native-body/f1-contracts/IAutoMovieHumanF1SegmentLengths";
import { HUMAN_F1_SEGMENT_LENGTH_SPEC } from "../../native-body/f1/HUMAN_F1_SEGMENT_LENGTH_SPEC";
import { readHumanSegmentLengths } from "../../native-body/segment-lengths/readHumanSegmentLengths";

/**
 * F1's own lengths, derived from her chain and datums via `readHumanSegmentLengths`.
 */
export function humanF1SegmentLengthsReference(): IAutoMovieHumanF1SegmentLengths.IFields {
  return readHumanSegmentLengths(
    HUMAN_F1_SEGMENT_LENGTH_SPEC.chain,
    HUMAN_F1_SEGMENT_LENGTH_SPEC.points,
    HUMAN_F1_SEGMENT_LENGTH_SPEC.directions,
    HUMAN_F1_SEGMENT_LENGTH_SPEC.fingers,
  );
}
