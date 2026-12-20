import type { IAutoMovieVector3 } from "@automovie/interface";

import { softenTwoBoneDistance } from "../softenTwoBoneDistance";

export function prepareSoftenHingedSwivel(
  upper: number,
  lower: number,
  ratio: number,
): (root: IAutoMovieVector3, target: IAutoMovieVector3) => IAutoMovieVector3 {
  const chain: number = upper + lower;
  const da: number = chain * Math.min(1, Math.max(0, ratio));
  const ds: number = chain - da;
  return (
    root: IAutoMovieVector3,
    target: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    const dx: number = target.x - root.x;
    const dy: number = target.y - root.y;
    const dz: number = target.z - root.z;
    const distance: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (distance <= da || distance <= 0 || ds <= 0) return { ...target };
    const length: number = softenTwoBoneDistance(distance, da, ds);
    const scale: number = length / distance;
    return {
      x: root.x + dx * scale,
      y: root.y + dy * scale,
      z: root.z + dz * scale,
    };
  };
}
