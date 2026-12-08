import type { IAutoMovieMotionHumanInteractionMesh } from "@automovie/interface";

import type { IInteractionMeshBone } from "./IInteractionMeshBone";
import type { IInteractionMeshBoneRead } from "./IInteractionMeshBoneRead";

/**
 * A bone's places in the coordinates, and its reader.
 */
export function prepareInteractionMeshBone(
  bone: IAutoMovieMotionHumanInteractionMesh.IProps["bones"][number],
): IInteractionMeshBone {
  const first: number = 3 * bone.from;
  const second: number = 3 * bone.to;
  return {
    index: [first, first + 1, first + 2, second, second + 1, second + 2],
    read: (x: Float64Array): IInteractionMeshBoneRead => {
      const dx: number = x[first]! - x[second]!;
      const dy: number = x[first + 1]! - x[second + 1]!;
      const dz: number = x[first + 2]! - x[second + 2]!;
      const length: number = Math.hypot(dx, dy, dz);
      return { dx, dy, dz, length, miss: length - bone.length };
    },
  };
}
