import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1Placement,
} from "@automovie/interface";

import type { AutoMovieHumanPathRuns } from "../../../generation/body/surface/AutoMovieHumanPathRuns";
import { HUMAN_F1_TRUNK_LENGTH_PARAMS } from "../../../generation/f1/HUMAN_F1_TRUNK_LENGTH_PARAMS";
import { humanPathRunsIdentity } from "../../kinematics/path-runs/humanPathRunsIdentity";
import { HUMAN_F1_PLACEMENT_REFERENCE } from "../../native-body/f1-placement/HUMAN_F1_PLACEMENT_REFERENCE";
import type { IHumanTrunkLengthParams } from "../../trunk-connections/trunk-length/IHumanTrunkLengthParams";
import { buildHumanTrunkLengthMap } from "../../trunk-connections/trunk-length/buildHumanTrunkLengthMap";
import type { IHumanF1TrunkLengthReading } from "./IHumanF1TrunkLengthReading";
import { humanF1TrunkLengthReading } from "./humanF1TrunkLengthReading";

/**
 * Build F1's trunk material station map by reading frame deltas and delegating
 * to `buildHumanTrunkLengthMap` with `HUMAN_F1_TRUNK_LENGTH_PARAMS` as default.
 */
export function humanF1TrunkLengthMap(
  frames: IAutoMovieHumanF1Placement.IFrames,
  crown?: AutoMovieVector3Tuple,
  params: IHumanTrunkLengthParams = HUMAN_F1_TRUNK_LENGTH_PARAMS,
): AutoMovieHumanPathRuns.IMap {
  if (frames === HUMAN_F1_PLACEMENT_REFERENCE && crown === undefined)
    return humanPathRunsIdentity;
  const read: IHumanF1TrunkLengthReading = humanF1TrunkLengthReading(
    frames,
    crown,
  );
  return buildHumanTrunkLengthMap(
    {
      shift: read.shift,
      trunk: read.trunk,
      neck: read.neck,
      head: read.head,
    },
    params,
  );
}
