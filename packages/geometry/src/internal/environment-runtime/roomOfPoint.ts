import type {
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import type { IRoomFace } from "./IRoomFace";
import type { IRoomOpenSide } from "./IRoomOpenSide";
import { environmentFrame } from "./environmentFrame";
import { measureRegionVolume } from "./measureRegionVolume";
import type { prepareRoomLocator } from "./prepareRoomLocator";
import { prepareRegionParents } from "./prepareRegionParents";
import { regionAtPoint } from "./regionAtPoint";

/**
 * Resolve which compiled room or enclosed region contains a world-space `point`
 * (#8812 / #8835) in one direct AABB-filtered pass without building a transient
 * BVH or integrating face volumes of non-containing or open-sided regions.
 */
export function roomOfPoint(
  regions: Parameters<typeof prepareRoomLocator>[0],
  point: IAutoMovieVector3,
): {
  readonly spaceId: string;
  readonly enclosed: boolean;
} | null {
  if (regions.length === 0) return null;
  const scale: number = Math.max(
    1,
    Math.abs(point.x),
    Math.abs(point.y),
    Math.abs(point.z),
  );
  const eps: number = weldDistance(scale);
  const candidates: IEnvironmentRegionRecord[] = [];
  for (let index: number = 0; index < regions.length; ++index) {
    const region = regions[index]!;
    const bounds: IAutoMovieWorldBounds =
      region.bounds ?? facesBounds(region.faces);
    if (
      point.x < bounds.min.x - eps ||
      point.x > bounds.max.x + eps ||
      point.y < bounds.min.y - eps ||
      point.y > bounds.max.y + eps ||
      point.z < bounds.min.z - eps ||
      point.z > bounds.max.z + eps
    ) {
      continue;
    }
    const openSides: readonly IRoomOpenSide[] = region.openSides ?? [];
    candidates.push({
      spaceId: region.spaceId,
      path: region.path,
      inside: region.inside ?? null,
      declarationIndex: index,
      bounds,
      frame: region.frame ?? environmentFrame(),
      faces: region.faces,
      openSides,
      enclosed: false,
      volumeCubicMeters: 0,
      surfaceSquareMeters: 0,
      ...(region.planOuter ? { planOuter: region.planOuter } : {}),
      ...(region.planHoles ? { planHoles: region.planHoles } : {}),
      ...(region.yRange ? { yRange: region.yRange } : {}),
    });
  }
  if (candidates.length === 0) return null;
  const hit: IEnvironmentRegionRecord | null = regionAtPoint(candidates, point, candidates.length > 1 ? prepareRegionParents(regions) : undefined);
  if (!hit) return null;
  const enclosed: boolean =
    hit.openSides.length === 0 &&
    measureRegionVolume(hit.faces).volumeCubicMeters > 0;
  return { spaceId: hit.spaceId, enclosed };
}

function facesBounds(faces: readonly IRoomFace[]): IAutoMovieWorldBounds {
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  for (const face of faces) {
    for (const p of face.outline) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.z < minZ) minZ = p.z;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
      if (p.z > maxZ) maxZ = p.z;
    }
  }
  if (minX === Infinity) {
    return { min: { x: 0, y: 0, z: 0 }, max: { x: 0, y: 0, z: 0 } };
  }
  return {
    min: { x: minX, y: minY, z: minZ },
    max: { x: maxX, y: maxY, z: maxZ },
  };
}
