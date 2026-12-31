import type {
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import type { IRoomOpenSide } from "./IRoomOpenSide";
import { boundRoomFaces } from "./boundRoomFaces";
import { environmentFrame } from "./environmentFrame";
import { measureRegionVolume } from "./measureRegionVolume";
import { pointInBounds } from "./pointInBounds";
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
  const candidates: IEnvironmentRegionRecord[] = [];
  for (let index: number = 0; index < regions.length; ++index) {
    const region = regions[index]!;
    const bounds: IAutoMovieWorldBounds =
      region.bounds ?? boundRoomFaces(region.faces);
    if (!pointInBounds(point, bounds)) continue;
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
