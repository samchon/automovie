import type { IAutoMovieResolvedBone, IAutoMovieResolvedBones } from "@automovie/interface";

export function plantedFoot(x: number, y: number, index: number): IAutoMovieResolvedBones {
  const bones: IAutoMovieResolvedBone[] = [];
  bones[index] = {
    bone: "leftFoot", worldPosition: { x, y, z: 0 },
    localRotation: { x: 0, y: 0, z: 0, w: 1 },
    worldRotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  return bones;
}
