import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import type { AutoMovieHumanPathRuns } from "../../../generation/body/surface/AutoMovieHumanPathRuns";
import { humanPathRunsIdentity } from "../../kinematics/path-runs/humanPathRunsIdentity";
import type {
  IAutoMovieHumanF1Placement,
} from "../../native-body/f1-contracts/IAutoMovieHumanF1Placement";
import { HUMAN_F1_PLACEMENT_REFERENCE } from "../../native-body/f1-placement/HUMAN_F1_PLACEMENT_REFERENCE";
import { humanF1PlacementFrame } from "../../native-body/f1-placement/humanF1PlacementFrame";
import { humanF1PlacementFrames } from "../../native-body/f1-placement/humanF1PlacementFrames";
import { HUMAN_F1_TRUNK_LENGTH_PARAMS } from "../../native-body/f1/HUMAN_F1_TRUNK_LENGTH_PARAMS";
import { buildHumanTrunkLengthMap } from "../../trunk-connections/trunk-length/buildHumanTrunkLengthMap";
import { prepareHumanThoraxCarry } from "../trunk-connection/prepareHumanThoraxCarry";
import { HUMAN_F1_TRUNK_LENGTH_FLOOR } from "./HUMAN_F1_TRUNK_LENGTH_FLOOR";
import { HUMAN_F1_TRUNK_LENGTH_TANGENT } from "./HUMAN_F1_TRUNK_LENGTH_TANGENT";
import type { IHumanF1TrunkLengthReading } from "./IHumanF1TrunkLengthReading";
import { humanF1TrunkLengthReading } from "./humanF1TrunkLengthReading";

/** Bind one material map to a placed chain. Null denotes the identity. */
export function prepareHumanF1TrunkCarry(
  chain: readonly IAutoMovieHumanSegmentJoint[],
): ((local: AutoMovieVector3Tuple) => AutoMovieVector3Tuple) | null {
  const frames: IAutoMovieHumanF1Placement.IFrames = humanF1PlacementFrames(
    undefined,
    chain,
  );
  if (frames === HUMAN_F1_PLACEMENT_REFERENCE) return null;
  const read: IHumanF1TrunkLengthReading = humanF1TrunkLengthReading(frames);
  const map: AutoMovieHumanPathRuns.IMap = buildHumanTrunkLengthMap(
    read,
    HUMAN_F1_TRUNK_LENGTH_PARAMS,
  );
  if (map === humanPathRunsIdentity) return null;
  return prepareHumanThoraxCarry(
    humanF1PlacementFrame("thorax"),
    HUMAN_F1_TRUNK_LENGTH_FLOOR,
    HUMAN_F1_TRUNK_LENGTH_TANGENT,
    humanF1PlacementFrame("thorax", frames),
    read.tangent,
    read,
    map,
  );
}
