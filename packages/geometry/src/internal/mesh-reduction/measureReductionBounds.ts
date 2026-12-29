import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IReducedMeshCertificate } from "./IReducedMeshCertificate";

const OUTWARD_SCALE: number = 1 + 4 * Number.EPSILON;

/** Source bounds shared by the full-detail and reduced mesh certificates. */
export function measureReductionBounds(
  positions: ArrayLike<number>,
  vertexCount: number,
): IReducedMeshCertificate["bounds"] {
  if (vertexCount <= 0) {
    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    return { min: zero, max: zero, sphere: { center: zero, radius: 0 } };
  }
  let minX: number = Infinity, minY: number = Infinity, minZ: number = Infinity;
  let maxX: number = -Infinity, maxY: number = -Infinity, maxZ: number = -Infinity;
  for (let v: number = 0; v < vertexCount; ++v) {
    const x: number = positions[3 * v]!;
    const y: number = positions[3 * v + 1]!;
    const z: number = positions[3 * v + 2]!;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
  }
  const cx: number = 0.5 * (minX + maxX);
  const cy: number = 0.5 * (minY + maxY);
  const cz: number = 0.5 * (minZ + maxZ);
  let radiusSq: number = 0;
  for (let v: number = 0; v < vertexCount; ++v) {
    const dx: number = positions[3 * v]! - cx;
    const dy: number = positions[3 * v + 1]! - cy;
    const dz: number = positions[3 * v + 2]! - cz;
    const sq: number = dx * dx + dy * dy + dz * dz;
    if (sq > radiusSq) radiusSq = sq;
  }
  return {
    min: { x: minX, y: minY, z: minZ },
    max: { x: maxX, y: maxY, z: maxZ },
    sphere: {
      center: { x: cx, y: cy, z: cz },
      radius: Math.sqrt(radiusSq) * OUTWARD_SCALE,
    },
  };
}
