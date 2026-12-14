import type {
  AutoMovieHumanoidBone,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { BONE_INDEX } from "../../skeleton-bones/BONE_INDEX";
import type { IPoseFrames } from "./IPoseFrames";
import type { IPreparedPoseDemand } from "./IPreparedPoseDemand";
import type { IPreparedPoseReading } from "./IPreparedPoseReading";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import type { PoseFrameSource } from "./PoseFrameSource";
import { preparePoseBoneDemand } from "./preparePoseBoneDemand";
import { prepareReadPoseFrameBone } from "./prepareReadPoseFrameBone";

/** Read complete frames or ask a pose snapshot for the requested channels. */
export function prepareReadPreparedPose(
  rig: IPreparedSkeletonRig,
): (
  source: IPoseFrames | PoseFrameSource,
) => IPreparedPoseReading {
  const count: number = rig.tables.count;
  const boneOf: (
    frames: IPoseFrames,
    index: number,
  ) => IAutoMovieResolvedBone = prepareReadPoseFrameBone(rig.tables.names);
  const every: readonly number[] = preparePoseBoneDemand(rig);
  function row(index: number): number {
    if (!Number.isInteger(index) || index < 0 || index >= count)
      throw new RangeError(`A reading has no bone row ${index}`);
    return index;
  }
  return (source: IPoseFrames | PoseFrameSource): IPreparedPoseReading => {
    const capture: PoseFrameSource = typeof source === "function"
      ? source
      : (): IPoseFrames => source;
    function select(demand?: IPreparedPoseDemand): IAutoMovieResolvedBones {
      const frames: IPoseFrames = capture(demand);
      const bones: (IAutoMovieResolvedBone | undefined)[] = [];
      for (const index of demand?.rows ?? every)
        bones[rig.bones[index]!] = boneOf(frames, index);
      return bones;
    }
    const reading: IPreparedPoseReading = {
      get owner(): IPreparedPoseReading {
        return reading;
      },
      rig,
      select,
      map: (): IAutoMovieResolvedBones => select(),
      index: (name: AutoMovieHumanoidBone): number =>
        rig.rows[BONE_INDEX[name]] ?? -1,
      position: (index: number, into: IAutoMovieVector3): IAutoMovieVector3 => {
        const at: number = 3 * row(index);
        const frames: IPoseFrames = capture(index, "position");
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
        const frames: IPoseFrames = capture(index, "rotation");
        into.x = frames.rotation[at]!;
        into.y = frames.rotation[at + 1]!;
        into.z = frames.rotation[at + 2]!;
        into.w = frames.rotation[at + 3]!;
        return into;
      },
      bone: (index: number): IAutoMovieResolvedBone =>
        boneOf(capture(row(index)), index),
    };
    return reading;
  };
}
