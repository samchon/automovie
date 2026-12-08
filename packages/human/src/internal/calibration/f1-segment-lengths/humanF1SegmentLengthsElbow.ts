import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_F1_SEGMENT_LENGTH_SPEC } from "../../native-body/f1/HUMAN_F1_SEGMENT_LENGTH_SPEC";
import { solveHumanElbowOffsetOnRun } from "../../native-body/segment-lengths/solveHumanElbowOffsetOnRun";

/**
 * Solve the elbow's centre along F1's shoulder-turn run via
 * `solveHumanElbowOffsetOnRun` and `HUMAN_F1_SEGMENT_LENGTH_SPEC.elbowTurnLocal`.
 */
export function humanF1SegmentLengthsElbow(
  offset: AutoMovieVector3Tuple,
  length: number,
): AutoMovieVector3Tuple {
  return solveHumanElbowOffsetOnRun(
    offset,
    HUMAN_F1_SEGMENT_LENGTH_SPEC.elbowTurnLocal,
    length,
  );
}
