import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1Placement,
} from "@automovie/interface";

import type { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";
import { humanSegmentFrameToLocalDirection } from "../../kinematics/segment-frame/humanSegmentFrameToLocalDirection";
import { humanF1PlacementFrame } from "../../native-body/f1-placement/humanF1PlacementFrame";
import { HUMAN_F1_TRUNK_LENGTH_FLOOR } from "./HUMAN_F1_TRUNK_LENGTH_FLOOR";
import { HUMAN_F1_TRUNK_LENGTH_TANGENT } from "./HUMAN_F1_TRUNK_LENGTH_TANGENT";
import type { IHumanF1TrunkLengthReading } from "./IHumanF1TrunkLengthReading";
import { humanF1TrunkLengthReading } from "./humanF1TrunkLengthReading";

/**
 * How far the map leaves a point of f1's thorax behind the thorax's own move,
 * in the person's thorax frame, mm: its station's move less the thorax's, the
 * hip centres' shift and the trunk's change, along the person's path. The
 * neck's change does not move the thorax, though its ramp's window reaches a
 * little below suprasternale.
 */
export function humanF1TrunkLengthLag(
  frames: IAutoMovieHumanF1Placement.IFrames,
  m: AutoMovieHumanPathRuns.IMap,
  point: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const read: IHumanF1TrunkLengthReading = humanF1TrunkLengthReading(frames);
  const s: number = AutoMovieEngineSolidVector.dot(
    AutoMovieEngineSolidVector.sub(point, HUMAN_F1_TRUNK_LENGTH_FLOOR),
    HUMAN_F1_TRUNK_LENGTH_TANGENT,
  );
  const short: number = m(s) - s - (read.shift + read.trunk);
  return humanSegmentFrameToLocalDirection(
    humanF1PlacementFrame("thorax", frames),
    AutoMovieEngineSolidVector.scale(read.tangent, short),
  );
}
