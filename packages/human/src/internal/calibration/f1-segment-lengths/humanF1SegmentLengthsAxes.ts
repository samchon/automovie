import { HUMAN_F1_SEGMENT_LENGTH_SPEC } from "../../native-body/f1/HUMAN_F1_SEGMENT_LENGTH_SPEC";
import { readHumanExtremityAxes } from "../../native-body/segment-lengths/readHumanExtremityAxes";
import type { IHumanF1SegmentLengthsAxesResult } from "./IHumanF1SegmentLengthsAxesResult";

/**
 * The hand's and the foot's axes in their own frames for F1, delegating to
 * `readHumanExtremityAxes` with `HUMAN_F1_SEGMENT_LENGTH_SPEC`.
 */
export function humanF1SegmentLengthsAxes(): IHumanF1SegmentLengthsAxesResult {
  const axes = readHumanExtremityAxes(
    HUMAN_F1_SEGMENT_LENGTH_SPEC.chain,
    HUMAN_F1_SEGMENT_LENGTH_SPEC.points,
    HUMAN_F1_SEGMENT_LENGTH_SPEC.directions,
  );
  return {
    hand: [axes.hand[0], axes.hand[1]],
    foot: [axes.foot[0], axes.foot[1]],
  };
}
