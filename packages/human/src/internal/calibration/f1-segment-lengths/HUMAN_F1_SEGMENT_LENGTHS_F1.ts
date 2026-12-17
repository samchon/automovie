
import type {
  IAutoMovieHumanF1SegmentLengths,
} from "../../native-body/f1-contracts/IAutoMovieHumanF1SegmentLengths";
import { humanF1SegmentLengthsReference } from "./humanF1SegmentLengthsReference";

/** f1's lengths, read once. */
export const HUMAN_F1_SEGMENT_LENGTHS_F1: IAutoMovieHumanF1SegmentLengths.IFields = humanF1SegmentLengthsReference();
