import type {
  AutoMovieMatrix3Tuple,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { humanSegmentFrameColumns } from "./humanSegmentFrameColumns";
import { humanSegmentFrameMatrix } from "./humanSegmentFrameMatrix";
import { humanSegmentFrameMultiply } from "./humanSegmentFrameMultiply";
import { humanSegmentFrameToWorld } from "./humanSegmentFrameToWorld";

/**
 * The frames of a posed chain: `A_child = A_parent R` and `o_child = o_parent + A_parent offset`, parent first. `pose` gives a joint's
 * replacement rotation by name; undefined keeps its reference rotation, so
 * `world(joints, () => undefined)` reconstructs the reference frames. A supplied
 * rotation replaces that reference rather than multiplying it as a delta.
 */
export function humanSegmentFrameWorld(
  joints: readonly IAutoMovieHumanSegmentJoint[],
  pose: IAutoMovieHumanSegmentFrame.WorldPose,
): Map<string, IAutoMovieHumanSegmentFrame> {
  const out: Map<string, IAutoMovieHumanSegmentFrame> = new Map();
  for (const joint of joints) {
    const rotation: AutoMovieMatrix3Tuple =
      pose(joint.name) ?? joint.rotation;
    if (joint.parent === null) {
      out.set(
        joint.name,
        humanSegmentFrameColumns([...joint.offset], rotation),
      );
      continue;
    }
    const parent: IAutoMovieHumanSegmentFrame | undefined = out.get(
      joint.parent,
    );
    if (parent === undefined)
      throw new Error(
        "Joint " + joint.name + " precedes its parent " + joint.parent,
      );
    out.set(
      joint.name,
      humanSegmentFrameColumns(
        humanSegmentFrameToWorld(parent, joint.offset),
        humanSegmentFrameMultiply(humanSegmentFrameMatrix(parent), rotation),
      ),
    );
  }
  return out;
}
