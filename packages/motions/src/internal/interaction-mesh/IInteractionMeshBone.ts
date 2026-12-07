import type { IInteractionMeshBoneRead } from "./IInteractionMeshBoneRead";

/**
 * A bone's coordinates and its reader.
 */
export interface IInteractionMeshBone {
  index: readonly number[];
  read: (x: Float64Array) => IInteractionMeshBoneRead;
}
