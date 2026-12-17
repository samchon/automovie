import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type {
  IAutoMovieHumanF1SegmentLengths,
} from "../../native-body/f1-contracts/IAutoMovieHumanF1SegmentLengths";
import { HUMAN_F1_SEGMENT_LENGTH_SPEC } from "../../native-body/f1/HUMAN_F1_SEGMENT_LENGTH_SPEC";
import { scaleHumanSegmentLengthLocal } from "../../native-body/segment-lengths/scaleHumanSegmentLengthLocal";
import { HUMAN_F1_SEGMENT_LENGTHS_F1 } from "./HUMAN_F1_SEGMENT_LENGTHS_F1";

/**
 * Scale an F1 stored datum's local coordinates at a person's segment lengths
 * (`scaleHumanSegmentLengthLocal`).
 */
export function humanF1SegmentLengthsLocal(
  fields: IAutoMovieHumanF1SegmentLengths.IFields,
  name: string,
): AutoMovieVector3Tuple {
  return scaleHumanSegmentLengthLocal(
    fields,
    HUMAN_F1_SEGMENT_LENGTHS_F1,
    name,
    HUMAN_F1_SEGMENT_LENGTH_SPEC,
  );
}
