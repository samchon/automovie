import type {
  AutoMovieHumanoidBone,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../AutoMovieEngineBoneIndex";
import type { IPreparedPoseReading } from "./IPreparedPoseReading";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { composePoseFrames } from "./composePoseFrames";
import { indexResolvedBones } from "./indexResolvedBones";
import { preparePoseBoneDemand } from "./preparePoseBoneDemand";

/*
 * One composed pose as the value its producer hands to every reader of its
 * bones: reading a bone admits and composes nothing.
 */
export function readPreparedPose(
  rig: IPreparedSkeletonRig,
  frames: composePoseFrames.IFrames,
): IPreparedPoseReading {
  const names: readonly AutoMovieHumanoidBone[] = rig.tables.names;
  function row(index: number): number {
    if (index < 0 || index >= names.length)
      throw new RangeError(`A reading has no bone row ${index}`);
    return index;
  }
  function bone(index: number): IAutoMovieResolvedBone {
    return composePoseFrames.bone(names, frames, row(index));
  }
  const reading: IPreparedPoseReading = {
    rig,
    map: (
      requested?: readonly AutoMovieHumanoidBone[],
    ): IAutoMovieResolvedBones =>
      indexResolvedBones(
        preparePoseBoneDemand(rig.rows, names.length, requested).map(bone),
      ),
    index: (name: AutoMovieHumanoidBone): number =>
      rig.rows[AutoMovieEngineBoneIndex[name]] ?? -1,
    position: (index: number, into: IAutoMovieVector3): IAutoMovieVector3 => {
      const at: number = 3 * row(index);
      into.x = frames.position[at]!;
      into.y = frames.position[at + 1]!;
      into.z = frames.position[at + 2]!;
      return into;
    },
    rotation: (
      index: number,
      into: IAutoMovieQuaternion,
    ): IAutoMovieQuaternion => {
      const at: number = 4 * row(index);
      into.x = frames.rotation[at]!;
      into.y = frames.rotation[at + 1]!;
      into.z = frames.rotation[at + 2]!;
      into.w = frames.rotation[at + 3]!;
      return into;
    },
    bone,
  };
  reading.owner = reading;
  return reading;
}
