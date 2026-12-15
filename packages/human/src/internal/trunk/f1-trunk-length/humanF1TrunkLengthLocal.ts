import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1Placement,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import type { AutoMovieHumanPathRuns } from "../../../generation/body/surface/AutoMovieHumanPathRuns";
import { humanPathRunsIdentity } from "../../kinematics/path-runs/humanPathRunsIdentity";
import { humanF1PlacementFrames } from "../../native-body/f1-placement/humanF1PlacementFrames";
import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";
import { humanF1TrunkLengthLag } from "./humanF1TrunkLengthLag";
import { humanF1TrunkLengthMap } from "./humanF1TrunkLengthMap";

/**
 * A thorax datum's local coordinates at a person: its stored coordinates
 * moved along the path as `carry` moves a joint centre.
 *
 * @param name The datum's name in `AutoMovieHumanF1Placing.POINTS`; it must
 *   stand in the thorax's frame.
 * @param local Its stored local coordinates, mm.
 * @param chain The person's chain.
 * @returns Its local coordinates at the person.
 */
export function humanF1TrunkLengthLocal(
  name: string,
  local: AutoMovieVector3Tuple,
  chain: readonly IAutoMovieHumanSegmentJoint[],
): AutoMovieVector3Tuple {
  const frames: IAutoMovieHumanF1Placement.IFrames = humanF1PlacementFrames(
    undefined,
    chain,
  );
  const m: AutoMovieHumanPathRuns.IMap = humanF1TrunkLengthMap(frames);
  return m === humanPathRunsIdentity
    ? local
    : AutoMovieCoreSolidVector.add(
        local,
        humanF1TrunkLengthLag(frames, m, humanF1PlacementPoint(name)),
      );
}
