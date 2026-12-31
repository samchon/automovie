import type { IAutoMovieRigSolidGround } from "@automovie/interface";
import { cutConvex } from "./cutConvex";
import type { IGroundCache } from "./IGroundCache";

/** Index hole extents and keep a planar boundary for convex ground. */
export function groundCacheOf(ground: IAutoMovieRigSolidGround["ground"]): IGroundCache {
  const convex: boolean = cutConvex(ground.boundary).length === 1;
  const holeBounds: {
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  }[] = [];
  for (const hole of ground.holes) {
    if (hole.length === 0) continue;
    let minX: number = Infinity;
    let maxX: number = -Infinity;
    let minZ: number = Infinity;
    let maxZ: number = -Infinity;
    for (const { x, z } of hole) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
    holeBounds.push({ minX, maxX, minZ, maxZ });
  }
  const entry: IGroundCache = {
    convex,
    boundary2d: convex ? ground.boundary.map(({ x, z }) => [x, z] as const) : null,
    holeBounds,
  };
  return entry;
}
