import type { IAutoMovieVector3, IAutoMovieWorldBounds } from "@automovie/interface";

import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentFrame } from "./environmentFrame";
import { measureRegionVolume } from "./measureRegionVolume";
import { regionAtPoint } from "./regionAtPoint";

/**
 * Resolve which compiled room or enclosed region contains a world-space `point`
 * (#8812 / #8835).
 *
 * Covers both standalone enclosed regions (`state.regions`) and building rooms
 * (`state.rooms`). Inner nested regions (`inside`) take precedence over outer
 * regions, and undeclared overlaps answer with the earliest declared region.
 */
export function roomOfPoint(
  state: Pick<IEnvironmentState, "layout" | "rooms"> & {
    readonly regions?: readonly IEnvironmentRegionRecord[];
  },
  point: IAutoMovieVector3,
): {
  readonly spaceId: string;
  readonly enclosed: boolean;
} | null {
  const combined: IEnvironmentRegionRecord[] = [...(state.regions ?? [])];
  const seenSpaceIds = new Set<string>(combined.map((r) => r.spaceId));

  let nextDeclIndex: number = combined.length;
  for (const room of state.rooms) {
    if (seenSpaceIds.has(room.spaceId)) continue;
    seenSpaceIds.add(room.spaceId);
    const spaceEntry = state.layout.spaces.find((s) => s.id === room.spaceId);
    const path = (spaceEntry?.path ?? [room.spaceId]) as readonly [string, ...string[]];
    const bounds: IAutoMovieWorldBounds = facesBounds(room.faces);
    const measured = measureRegionVolume(room.faces);
    combined.push({
      spaceId: room.spaceId,
      path,
      inside: null,
      declarationIndex: nextDeclIndex++,
      bounds,
      frame: environmentFrame(),
      faces: room.faces,
      openSides: [],
      enclosed: measured.volumeCubicMeters > 1e-12,
      volumeCubicMeters: measured.volumeCubicMeters,
      surfaceSquareMeters: measured.surfaceSquareMeters,
    });
  }

  const hit: IEnvironmentRegionRecord | null = regionAtPoint(combined, point);
  return hit ? { spaceId: hit.spaceId, enclosed: hit.enclosed } : null;
}

function facesBounds(
  faces: readonly IEnvironmentState["rooms"][number]["faces"][number][],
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
