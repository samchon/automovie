import type {
  AutoMovieHumanoidBone,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../../../kinematics/AutoMovieEngineBoneIndex";
import type { IPreparedPoseReading } from "./IPreparedPoseReading";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import type { IPoseFrames } from "./IPoseFrames";
import { prepareReadPoseFrameBone } from "./prepareReadPoseFrameBone";
import { preparePoseBoneDemand } from "./preparePoseBoneDemand";

/** Bind readers to already composed frames from the same rig. */
export function prepareReadPreparedPose(
  rig: IPreparedSkeletonRig,
): (frames: IPoseFrames) => IPreparedPoseReading {
  const count: number = rig.tables.count;
  const boneOf: (
    frames: IPoseFrames,
    index: number,
  ) => IAutoMovieResolvedBone = prepareReadPoseFrameBone(rig.tables.names);
  const every: readonly number[] = preparePoseBoneDemand(rig);
  function row(index: number): number {
    if (index < 0 || index >= count)
      throw new RangeError(`A reading has no bone row ${index}`);
    return index;
  }
  return (frames: IPoseFrames): IPreparedPoseReading => {
    const reading: IPreparedPoseReading = {
      get owner(): IPreparedPoseReading {
        return reading;
      },
      rig,
      map: (): IAutoMovieResolvedBones => {
        const bones: (IAutoMovieResolvedBone | undefined)[] = [];
        for (const index of every)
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
