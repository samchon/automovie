import type { IAutoMovieBone, IAutoMovieSkeleton } from "@automovie/interface";

/**
 * Height of the rest hips above the ground, in model units.
 *
 * The ground is the plane Y = 0. A rig that reaches below it stands on its lowest
 * bone, as in `convertBVHToVRMAnimation.ts` of vrm-c's bvh2vrma at da148d9a37. MIT
 * License, Copyright (c) 2023 VRM Consortium.
 *
 * @param skeleton An admitted rig whose root is the hips.
 * @param floor World Y of its lowest rest bone.
 */
export function restHipsHeight(
  skeleton: IAutoMovieSkeleton,
  floor: number,
): number {
  const hips: IAutoMovieBone = skeleton.bones.find(
    ({ bone }: IAutoMovieBone): boolean => bone === "hips",
  )!;
  return hips.rest.translation.y - Math.min(0, floor);
}
