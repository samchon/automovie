import type {
  IAutoMovieEnvironmentRoomFace,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import type { IRoomFace } from "./IRoomFace";
import type { IRoomOpenSide } from "./IRoomOpenSide";
import { environmentFrame } from "./environmentFrame";
import { measureRegionVolume } from "./measureRegionVolume";
import { regionAtPoint } from "./regionAtPoint";

/**
 * Resolve which compiled room or enclosed region contains a world-space `point`
 * (#8812 / #8835).
 *
 * Accepts either public region descriptors or full environment-state records.
 * Inner nested regions (`inside`) take precedence over outer regions, and
 * undeclared overlaps answer with the earliest declared region.
 */
export function roomOfPoint(
  regions: readonly {
    readonly spaceId: string;
    readonly path: readonly [string, ...string[]];
    readonly inside?: readonly [string, ...string[]] | null;
    readonly bounds?: IAutoMovieWorldBounds;
    readonly faces: readonly (IRoomFace | IAutoMovieEnvironmentRoomFace)[];
    readonly openSides?: readonly IRoomOpenSide[];
    readonly frame?: IEnvironmentRegionRecord["frame"];
    readonly planOuter?: IEnvironmentRegionRecord["planOuter"];
    readonly planHoles?: IEnvironmentRegionRecord["planHoles"];
    readonly yRange?: IEnvironmentRegionRecord["yRange"];
  }[],
  point: IAutoMovieVector3,
): {
  readonly spaceId: string;
  readonly enclosed: boolean;
} | null {
  const records: IEnvironmentRegionRecord[] = regions.map((region, index) => {
    const openSides: readonly IRoomOpenSide[] = region.openSides ?? [];
    const measured = measureRegionVolume(region.faces);
    const enclosed: boolean =
      openSides.length === 0 && measured.volumeCubicMeters > 1e-12;
    return {
      spaceId: region.spaceId,
      path: region.path,
      inside: region.inside ?? null,
      declarationIndex: index,
      bounds: region.bounds ?? facesBounds(region.faces),
      frame: region.frame ?? environmentFrame(),
      faces: region.faces,
      openSides,
      enclosed,
      volumeCubicMeters: enclosed ? measured.volumeCubicMeters : 0,
      surfaceSquareMeters: measured.surfaceSquareMeters,
      ...(region.planOuter ? { planOuter: region.planOuter } : {}),
      ...(region.planHoles ? { planHoles: region.planHoles } : {}),
      ...(region.yRange ? { yRange: region.yRange } : {}),
    };
  });

  const hit: IEnvironmentRegionRecord | null = regionAtPoint(records, point);
  return hit ? { spaceId: hit.spaceId, enclosed: hit.enclosed } : null;
}

function facesBounds(
  faces: readonly IRoomFace[],
): IAutoMovieWorldBounds {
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
