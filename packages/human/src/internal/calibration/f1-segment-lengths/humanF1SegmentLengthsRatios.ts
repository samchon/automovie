
import type {
  IAutoMovieHumanF1SegmentLengths,
} from "../../native-body/f1-contracts/IAutoMovieHumanF1SegmentLengths";
import { HUMAN_F1_SEGMENT_LENGTH_SPEC } from "../../native-body/f1/HUMAN_F1_SEGMENT_LENGTH_SPEC";
import { computeHumanSegmentLengthRatios } from "../../native-body/segment-lengths/computeHumanSegmentLengthRatios";
import { HUMAN_F1_SEGMENT_LENGTHS_F1 } from "./HUMAN_F1_SEGMENT_LENGTHS_F1";

/**
 * The ratios of a person's lengths to F1's; exactly one where they are equal.
 */
export function humanF1SegmentLengthsRatios(
  fields: IAutoMovieHumanF1SegmentLengths.IFields,
): Record<
  Exclude<keyof IAutoMovieHumanF1SegmentLengths.IFields, "phalanges">,
  number
> & { phalanges: Record<string, IAutoMovieHumanF1SegmentLengths.IBones> } {
  return computeHumanSegmentLengthRatios(
    fields,
    HUMAN_F1_SEGMENT_LENGTHS_F1,
    HUMAN_F1_SEGMENT_LENGTH_SPEC.fingers,
  );
}
