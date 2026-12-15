import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1Placement,
} from "@automovie/interface";

import type { AutoMovieHumanPathRuns } from "../../../generation/body/surface/AutoMovieHumanPathRuns";
import { humanF1PlacementFrame } from "../../native-body/f1-placement/humanF1PlacementFrame";
import { computeHumanTrunkLag } from "../../trunk-connections/trunk-length/computeHumanTrunkLag";
import { HUMAN_F1_TRUNK_LENGTH_FLOOR } from "./HUMAN_F1_TRUNK_LENGTH_FLOOR";
import { HUMAN_F1_TRUNK_LENGTH_TANGENT } from "./HUMAN_F1_TRUNK_LENGTH_TANGENT";
import type { IHumanF1TrunkLengthReading } from "./IHumanF1TrunkLengthReading";
import { humanF1TrunkLengthReading } from "./humanF1TrunkLengthReading";

/**
 * Compute F1's local thorax axial lag by delegating to `computeHumanTrunkLag`.
 */
export function humanF1TrunkLengthLag(
  frames: IAutoMovieHumanF1Placement.IFrames,
  m: AutoMovieHumanPathRuns.IMap,
  point: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const read: IHumanF1TrunkLengthReading = humanF1TrunkLengthReading(frames);
  const s: number = AutoMovieCoreSolidVector.dot(
    AutoMovieCoreSolidVector.sub(point, HUMAN_F1_TRUNK_LENGTH_FLOOR),
    HUMAN_F1_TRUNK_LENGTH_TANGENT,
  );
  return computeHumanTrunkLag(
    s,
    m,
    read.shift,
    read.trunk,
    read.tangent,
    humanF1PlacementFrame("thorax", frames),
  );
}
