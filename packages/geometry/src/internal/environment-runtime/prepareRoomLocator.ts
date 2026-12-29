import type {
  IAutoMovieEnvironmentRoomFace,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import type { IRoomFace } from "./IRoomFace";
import type { IRoomOpenSide } from "./IRoomOpenSide";
import { collisionIndex } from "./collisionIndex";
import { environmentFrame } from "./environmentFrame";
import { measureRegionVolume } from "./measureRegionVolume";
import { regionAtPoint } from "./regionAtPoint";

/**
 * Prepare room and enclosed-region geometry once for repeated acoustic and
 * point-containment queries across N sound events or probes (#8812 / #8835).
 *
 * Precomputes bounds, Gauss volume, surface area, and a spatial BVH (`collisionIndex`)
 * once per request (stateless across requests) so each `at(point)` or `measure(spaceId)`
 * call avoids recomputing face volumes or scanning unrelated rooms.
 */
export function prepareRoomLocator(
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
  onRegionPrepared?: (spaceId: string) => void,
): {
  readonly at: (
    point: IAutoMovieVector3,
  ) => { readonly spaceId: string; readonly enclosed: boolean } | null;
  readonly measure: (spaceId: string) => {
    readonly enclosed: boolean;
    readonly volumeCubicMeters: number;
    readonly surfaceSquareMeters: number;
    readonly faces: readonly (IRoomFace | IAutoMovieEnvironmentRoomFace)[];
    readonly openSides: readonly IRoomOpenSide[];
  } | null;
} {
  const records: IEnvironmentRegionRecord[] = [];
  const bySpaceId = new Map<
    string,
    {
      readonly record: IEnvironmentRegionRecord;
      readonly rawFaces: readonly (IRoomFace | IAutoMovieEnvironmentRoomFace)[];
    }
  >();

  for (let index = 0; index < regions.length; ++index) {
    const region = regions[index]!;
    onRegionPrepared?.(region.spaceId);
    const openSides: readonly IRoomOpenSide[] = region.openSides ?? [];
    const measured = measureRegionVolume(region.faces);
    const enclosed: boolean =
      openSides.length === 0 && measured.volumeCubicMeters > 1e-12;
    const record: IEnvironmentRegionRecord = {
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
    records.push(record);
    bySpaceId.set(region.spaceId, { record, rawFaces: region.faces });
  }

  const spatial = records.length > 0 ? collisionIndex(records) : null;
  const eps: number = 1e-9;

  return {
    at: (point) => {
      if (!spatial) return null;
      const nearby: readonly IEnvironmentRegionRecord[] = spatial({
        min: { x: point.x - eps, y: point.y - eps, z: point.z - eps },
        max: { x: point.x + eps, y: point.y + eps, z: point.z + eps },
      });
      if (nearby.length === 0) return null;
      const hit: IEnvironmentRegionRecord | null = regionAtPoint(nearby, point);
      return hit ? { spaceId: hit.spaceId, enclosed: hit.enclosed } : null;
    },
    measure: (spaceId) => {
      const entry = bySpaceId.get(spaceId);
      if (!entry) return null;
      const { record, rawFaces } = entry;
      return {
        enclosed: record.enclosed,
        volumeCubicMeters: record.volumeCubicMeters,
        surfaceSquareMeters: record.surfaceSquareMeters,
        faces: rawFaces,
        openSides: record.openSides,
      };
    },
  };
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
