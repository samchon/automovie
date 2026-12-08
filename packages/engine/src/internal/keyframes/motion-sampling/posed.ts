import type { IAutoMoviePose } from "@automovie/interface";

import { BONE_INDEX } from "../../skeleton-bones/BONE_INDEX";
import type { Angles } from "./Angles";
import type { IPosed } from "./IPosed";

/**
 * Index a pose's angles by bone: its last record of a bone, zero for an axis
 * left out, and the bones in the order they first appear.
 */
export function posed(pose: IAutoMoviePose): IPosed {
  const order: number[] = [];
  const angles: (Angles | undefined)[] = [];
  for (const joint of pose.joints) {
    const index: number = BONE_INDEX[joint.bone];
    if (angles[index] === undefined) order.push(index);
    angles[index] = [
      joint.flexion ?? 0,
      joint.abduction ?? 0,
      joint.twist ?? 0,
    ];
  }
  return { order, angles };
}
