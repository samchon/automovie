import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../../operations/AutoMovieGeometryKinematicsOperations";
/** Read a named bone as a fresh record with independently owned fields. */
export function prepareReadPoseFrameBone(
  names: readonly AutoMovieHumanoidBone[],
): (frames: IPoseFrames, index: number) => IAutoMovieResolvedBone {
  return (frames: IPoseFrames, index: number): IAutoMovieResolvedBone => {
    const q: number = 4 * index;
    const v: number = 3 * index;
    return {
      bone: names[index]!,
      localRotation: {
        x: frames.local[q]!,
        y: frames.local[q + 1]!,
        z: frames.local[q + 2]!,
        w: frames.local[q + 3]!,
      },
      worldRotation: {
        x: frames.rotation[q]!,
        y: frames.rotation[q + 1]!,
        z: frames.rotation[q + 2]!,
        w: frames.rotation[q + 3]!,
      },
      worldPosition: {
        x: frames.position[v]!,
        y: frames.position[v + 1]!,
        z: frames.position[v + 2]!,
      },
    };
  };
}

type IPoseFrames = SharedKinematics.IPoseFrames;
