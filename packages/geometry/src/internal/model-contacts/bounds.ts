import type { IAutoMovieMesh } from "@automovie/interface";

import type { IBoundsResult } from "./IBoundsResult";

/*
 * The componentwise extrema of a mesh's positions.
 */
export function bounds(mesh: IAutoMovieMesh): IBoundsResult {
  const positions: ArrayLike<number> = mesh.positions;
  let lowX: number = Infinity;
  let lowY: number = Infinity;
  let lowZ: number = Infinity;
  let highX: number = -Infinity;
  let highY: number = -Infinity;
  let highZ: number = -Infinity;
  for (let at: number = 0; at < positions.length; at += 3) {
    const x: number = positions[at]!;
    const y: number = positions[at + 1]!;
    const z: number = positions[at + 2]!;
    lowX = Math.min(lowX, x);
    highX = Math.max(highX, x);
    lowY = Math.min(lowY, y);
    highY = Math.max(highY, y);
    lowZ = Math.min(lowZ, z);
    highZ = Math.max(highZ, z);
  }
  return { low: [lowX, lowY, lowZ], high: [highX, highY, highZ] };
}
