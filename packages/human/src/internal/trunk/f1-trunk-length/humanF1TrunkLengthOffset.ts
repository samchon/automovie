import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanSegmentFrameToLocalDirection } from "../../kinematics/segment-frame/humanSegmentFrameToLocalDirection";
import { humanF1PlacementFrame } from "../../native-body/f1-placement/humanF1PlacementFrame";
import { solveHumanTrunkSegmentOffset } from "../../trunk-connections/trunk-length/solveHumanTrunkSegmentOffset";
import { HUMAN_F1_TRUNK_LENGTH_TANGENT } from "./HUMAN_F1_TRUNK_LENGTH_TANGENT";

/**
 * Solve F1's thorax or head segment offset at a person's target length by
 * delegating to `solveHumanTrunkSegmentOffset`.
 */
export function humanF1TrunkLengthOffset(
  segment: "thorax" | "head",
  offset: AutoMovieVector3Tuple,
  length: number,
): AutoMovieVector3Tuple {
  const tangent: AutoMovieVector3Tuple = humanSegmentFrameToLocalDirection(
    humanF1PlacementFrame(segment === "thorax" ? "pelvis" : "thorax"),
    HUMAN_F1_TRUNK_LENGTH_TANGENT,
  );
  return solveHumanTrunkSegmentOffset(segment, offset, tangent, length);
}
