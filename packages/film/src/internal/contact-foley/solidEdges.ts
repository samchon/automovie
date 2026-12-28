import type {
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ContactEdges } from "./ContactEdges";
import { boxEdges } from "./boxEdges";

/**
 * The edges of a solid in its own axes.
 *
 * @returns Null for ground, which has no size of its own.
 */
export function solidEdges(solid: IAutoMovieRigSolid): ContactEdges | null {
  switch (solid.kind) {
    case "terrain":
      return null;
    case "sphere":
      return boxEdges({
        x: 2 * solid.radius,
        y: 2 * solid.radius,
        z: 2 * solid.radius,
      });
    case "capsule":
      return boxEdges({
        x: 2 * solid.radius,
        y: 2 * (solid.halfLength + solid.radius),
        z: 2 * solid.radius,
      });
    case "cylinder":
      return boxEdges({
        x: 2 * solid.radius,
        y: 2 * solid.halfLength,
        z: 2 * solid.radius,
      });
    case "box":
      return boxEdges({
        x: 2 * solid.halfExtents.x,
        y: 2 * solid.halfExtents.y,
        z: 2 * solid.halfExtents.z,
      });
    case "hull":
      return boxEdges(hullSpans(solid.points));
    case "mesh":
      return boxEdges(meshSpans(solid.positions));
  }
}

/** Axis extents across hull points in one allocation-free scalar pass. */
function hullSpans(points: readonly IAutoMovieVector3[]): IAutoMovieVector3 {
  if (points.length === 0) return { x: 0, y: 0, z: 0 };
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
    x: Math.max(0, maxX - minX),
    y: Math.max(0, maxY - minY),
    z: Math.max(0, maxZ - minZ),
  };
}

/** Axis extents across flat mesh vertex coordinates in one allocation-free scalar pass. */
function meshSpans(positions: ArrayLike<number>): IAutoMovieVector3 {
  const count: number = Math.floor(positions.length / 3);
  if (count === 0) return { x: 0, y: 0, z: 0 };
  let minX: number = positions[0]!;
  let maxX: number = minX;
  let minY: number = positions[1]!;
  let maxY: number = minY;
  let minZ: number = positions[2]!;
  let maxZ: number = minZ;
  for (let i: number = 3, end: number = count * 3; i < end; i += 3) {
    const x: number = positions[i]!;
    const y: number = positions[i + 1]!;
    const z: number = positions[i + 2]!;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  return {
    x: Math.max(0, maxX - minX),
    y: Math.max(0, maxY - minY),
    z: Math.max(0, maxZ - minZ),
  };
}
