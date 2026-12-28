import type { IAutoMovieVector3 } from "@automovie/interface";

/** The centre of the points' bounds. Null without a point. */
export function regionCentre(
  points: readonly IAutoMovieVector3[],
): IAutoMovieVector3 | null {
  if (points.length === 0) return null;
  const first: IAutoMovieVector3 = points[0]!;
  let minX: number = first.x;
  let maxX: number = minX;
  let minY: number = first.y;
  let maxY: number = minY;
  let minZ: number = first.z;
  let maxZ: number = minZ;
  for (let i: number = 1; i < points.length; ++i) {
    const p: IAutoMovieVector3 = points[i]!;
    const x: number = p.x;
    const y: number = p.y;
    const z: number = p.z;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  return {
    x: minX / 2 + maxX / 2,
    y: minY / 2 + maxY / 2,
    z: minZ / 2 + maxZ / 2,
  };
}
