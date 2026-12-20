import { AutoMovieGeometryBoneIndex } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The identity orientation of a still body. */
const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/**
 * Prepare synthetic bone placements in canonical slots.
 *
 * @param bones The placed bones, in the same order as the supplied positions.
 * @returns A reader of positions in metres and a shared rotation.
 */
export function airbornePlaced(
  bones: readonly AutoMovieHumanoidBone[],
): (
  positions: readonly IAutoMovieVector3[],
  rotation?: IAutoMovieQuaternion,
) => IAutoMovieResolvedBones {
  const slots: readonly number[] = bones.map(
    (bone: AutoMovieHumanoidBone): number => AutoMovieGeometryBoneIndex[bone],
  );
  return (
    positions: readonly IAutoMovieVector3[],
    rotation: IAutoMovieQuaternion = STILL,
  ): IAutoMovieResolvedBones => {
    const resolved: (IAutoMovieResolvedBone | undefined)[] = [];
    for (let index: number = 0; index < slots.length; ++index)
      resolved[slots[index]!] = {
        bone: bones[index]!,
        localRotation: rotation,
        worldPosition: positions[index]!,
        worldRotation: rotation,
      };
    return resolved;
  };
}
