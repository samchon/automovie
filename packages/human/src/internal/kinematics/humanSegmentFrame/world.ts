import type { AutoMovieMatrix3Tuple, IAutoMovieHumanSegmentFrame, IAutoMovieHumanSegmentJoint } from "@automovie/interface";

import { matrix } from "./matrix";
import { columns } from "./columns";
import { toWorld } from "./toWorld";
import { multiply } from "./multiply";

export function world(
  joints: readonly IAutoMovieHumanSegmentJoint[],
  pose: IAutoMovieHumanSegmentFrame.WorldPose,
): Map<string, IAutoMovieHumanSegmentFrame> {
  const out: Map<string, IAutoMovieHumanSegmentFrame> = new Map();
  for (const joint of joints) {
    const rotation: AutoMovieMatrix3Tuple =
      pose(joint.name) ?? joint.rotation;
    if (joint.parent === null) {
      out.set(joint.name, columns([...joint.offset], rotation));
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
      columns(
        toWorld(parent, joint.offset),
        multiply(matrix(parent), rotation),
      ),
    );
  }
  return out;
}
