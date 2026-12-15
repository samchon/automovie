import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  IAutoMovieHumanF1Placement,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import type { AutoMovieHumanPathRuns } from "../../../generation/body/surface/AutoMovieHumanPathRuns";
import { humanPathRunsIdentity } from "../../kinematics/path-runs/humanPathRunsIdentity";
import { humanF1PlacementFrame } from "../../native-body/f1-placement/humanF1PlacementFrame";
import { humanF1PlacementFrames } from "../../native-body/f1-placement/humanF1PlacementFrames";
import { humanF1TrunkLengthLag } from "./humanF1TrunkLengthLag";
import { humanF1TrunkLengthMap } from "./humanF1TrunkLengthMap";

/**
 * The chain with the thorax's children below suprasternale carried by the
 * trunk's map: each joint centre's offset in the thorax's frame moved along
 * the path by what the map leaves it short of suprasternale's own move.
 * f1's chain, or a chain whose trunk is f1's, is returned as given.
 *
 * @param chain The person's chain after its segment lengths.
 * @returns The chain with the thorax's carried children.
 */
export function humanF1TrunkLengthCarry(
  chain: readonly IAutoMovieHumanSegmentJoint[],
): readonly IAutoMovieHumanSegmentJoint[] {
  const frames: IAutoMovieHumanF1Placement.IFrames = humanF1PlacementFrames(
    undefined,
    chain,
  );
  const m: AutoMovieHumanPathRuns.IMap = humanF1TrunkLengthMap(frames);
  if (m === humanPathRunsIdentity) return chain;
  return chain.map(
    (joint: IAutoMovieHumanSegmentJoint): IAutoMovieHumanSegmentJoint =>
      joint.parent !== "thorax" || joint.name === "head"
        ? joint
        : {
            ...joint,
            offset: AutoMovieCoreSolidVector.add(
              joint.offset,
              humanF1TrunkLengthLag(
                frames,
                m,
                humanF1PlacementFrame(joint.name).origin,
              ),
            ),
          },
  );
}
