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
import { preparePoseBoneDemand } from "./preparePoseBoneDemand";

/*
 * Prepare a rig for one composed pose as the value its producer hands to every reader of its
 * bones: reading a bone admits and composes nothing.
 */
export function prepareReadPreparedPose(
  rig: IPreparedSkeletonRig,
): (frames: composePoseFrames.IFrames) => IPreparedPoseReading {
  const count: number = rig.tables.count;
  const boneOf: (
    frames: composePoseFrames.IFrames,
    index: number,
  ) => IAutoMovieResolvedBone = composePoseFrames.prepareBone(rig.tables.names);
  const every: readonly number[] = preparePoseBoneDemand(rig);
  function row(index: number): number {
    if (index < 0 || index >= count)
      throw new RangeError(`A reading has no bone row ${index}`);
    return index;
  }
  return (frames: composePoseFrames.IFrames): IPreparedPoseReading => {
    const reading: IPreparedPoseReading = {
      get owner(): IPreparedPoseReading {
        return reading;
      },
      rig,
      map: (
        requested?: readonly AutoMovieHumanoidBone[],
      ): IAutoMovieResolvedBones => {
        const bones: (IAutoMovieResolvedBone | undefined)[] = [];
        for (const index of requested === undefined
          ? every
          : preparePoseBoneDemand(rig, requested))
          bones[rig.bones[index]!] = boneOf(frames, index);
        return bones;
      },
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
      bone: (index: number): IAutoMovieResolvedBone => boneOf(frames, row(index)),
    };
    return reading;
  };
}
