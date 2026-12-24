import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../../operations/AutoMovieGeometryKinematicsOperations";
import type { IPoseFrameReaders } from "./IPoseFrameReaders";
import type { IPoseFrameSelection } from "./IPoseFrameSelection";
type IPoseFrames = SharedKinematics.IPoseFrames;
import type { IPreparedPoseDemand } from "./IPreparedPoseDemand";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";

/** Project a frame buffer to the demanded bones as fresh public records. */
export function prepareReadPoseFrameBones(
  rig: IPreparedSkeletonRig,
  demand: IPreparedPoseDemand,
  selection?: IPoseFrameSelection,
): IPoseFrameReaders {
  const sourceNames: readonly AutoMovieHumanoidBone[] =
    selection?.tables.names ?? rig.tables.names;
  const count: number = demand.rows.length;
  const slots: Int32Array = new Int32Array(count);
  const indices: Int32Array = new Int32Array(count);
  const names: AutoMovieHumanoidBone[] = new Array<AutoMovieHumanoidBone>(
    count,
  );
  let mapLength: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const row: number = demand.rows[i]!;
    const slot: number = selection === undefined ? row : selection.slots[row]!;
    slots[i] = slot;
    const boneIndex: number = rig.bones[row]!;
    indices[i] = boneIndex;
    if (boneIndex + 1 > mapLength) mapLength = boneIndex + 1;
    names[i] = sourceNames[slot]!;
  }
  return {
    list: (frames: IPoseFrames): IAutoMovieResolvedBone[] => {
      const { local, rotation, position }: IPoseFrames = frames;
      const bones: IAutoMovieResolvedBone[] =
        new Array<IAutoMovieResolvedBone>(count);
      for (let i: number = 0; i < count; ++i) {
        const slot: number = slots[i]!;
        const q: number = 4 * slot;
        const v: number = 3 * slot;
        bones[i] = {
          bone: names[i]!,
          localRotation: {
            x: local[q]!,
            y: local[q + 1]!,
            z: local[q + 2]!,
            w: local[q + 3]!,
          },
          worldRotation: {
            x: rotation[q]!,
            y: rotation[q + 1]!,
            z: rotation[q + 2]!,
            w: rotation[q + 3]!,
          },
          worldPosition: {
            x: position[v]!,
            y: position[v + 1]!,
            z: position[v + 2]!,
          },
        };
      }
      return bones;
    },
    map: (frames: IPoseFrames): IAutoMovieResolvedBones => {
      const { local, rotation, position }: IPoseFrames = frames;
      const bones: (IAutoMovieResolvedBone | undefined)[] =
        new Array<IAutoMovieResolvedBone | undefined>(mapLength);
      for (let i: number = 0; i < count; ++i) {
        const slot: number = slots[i]!;
        const q: number = 4 * slot;
        const v: number = 3 * slot;
        bones[indices[i]!] = {
          bone: names[i]!,
          localRotation: {
            x: local[q]!,
            y: local[q + 1]!,
            z: local[q + 2]!,
            w: local[q + 3]!,
          },
          worldRotation: {
            x: rotation[q]!,
            y: rotation[q + 1]!,
            z: rotation[q + 2]!,
            w: rotation[q + 3]!,
          },
          worldPosition: {
            x: position[v]!,
            y: position[v + 1]!,
            z: position[v + 2]!,
          },
        };
      }
      return bones;
    },
  };
}
