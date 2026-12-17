import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type {
  IAutoMovieHumanF1SegmentLengths,
} from "../../native-body/f1-contracts/IAutoMovieHumanF1SegmentLengths";
import { stretchHumanFootDirection } from "../../native-body/segment-lengths/stretchHumanFootDirection";
import { HUMAN_F1_SEGMENT_LENGTHS_F1 } from "./HUMAN_F1_SEGMENT_LENGTHS_F1";
import { humanF1SegmentLengthsAxes } from "./humanF1SegmentLengthsAxes";

/**
 * Compute foot-spread stretch of a unit direction in the foot frame for F1
 * (`stretchHumanFootDirection`).
 */
export function humanF1SegmentLengthsStretch(
  fields: IAutoMovieHumanF1SegmentLengths.IFields,
  direction: AutoMovieVector3Tuple,
): number {
  return stretchHumanFootDirection(
    fields,
    HUMAN_F1_SEGMENT_LENGTHS_F1,
    humanF1SegmentLengthsAxes().foot,
    direction,
  );
}
