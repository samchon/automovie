import type { IAutoMovieResolvedBone, IAutoMovieResolvedBones } from "@automovie/interface";

import type { IPreparedPoseDemand } from "./IPreparedPoseDemand";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import type { IPoseFrameSelection } from "./IPoseFrameSelection";
import type { IPoseFrames } from "./IPoseFrames";
import { prepareReadPoseFrameBone } from "./prepareReadPoseFrameBone";
import type { IPoseFrameReaders } from "./IPoseFrameReaders";

/** Project a frame buffer to the demanded bones as fresh public records. */
export function prepareReadPoseFrameBones(
  rig: IPreparedSkeletonRig,
  demand: IPreparedPoseDemand,
  selection?: IPoseFrameSelection,
): IPoseFrameReaders {
  const bone: ReturnType<typeof prepareReadPoseFrameBone> =
    prepareReadPoseFrameBone(selection?.tables.names ?? rig.tables.names);
  const slots: readonly number[] =
    selection === undefined
      ? demand.rows
      : demand.rows.map((row: number): number => selection.slots[row]!);
  const indices: readonly number[] = demand.rows.map(
    (row: number): number => rig.bones[row]!,
  );
  return {
    list: (frames: IPoseFrames): IAutoMovieResolvedBone[] =>
      slots.map((slot: number): IAutoMovieResolvedBone => bone(frames, slot)),
    map: (frames: IPoseFrames): IAutoMovieResolvedBones => {
      const bones: (IAutoMovieResolvedBone | undefined)[] = [];
      for (let index: number = 0; index < slots.length; ++index)
        bones[indices[index]!] = bone(frames, slots[index]!);
      return bones;
    },
  };
}
