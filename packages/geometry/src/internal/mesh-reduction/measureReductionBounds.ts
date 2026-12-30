import type { IAutoMovieVector3 } from "@automovie/interface";

import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { upperSum } from "../shape-separation/upperSum";
import type { IReducedMeshCertificate } from "./IReducedMeshCertificate";

function midpoint(low: number, high: number): number {
  const sum: number = low + high;
  // Two like-signed finite endpoints can overflow before halving.
  return Math.abs(sum) === Infinity ? low / 2 + high / 2 : sum / 2;
}

function gap(a: number, b: number): number {
  return a < b ? upperSum(b, -a) : upperSum(a, -b);
}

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
  const cx: number = midpoint(minX, maxX);
  const cy: number = midpoint(minY, maxY);
  const cz: number = midpoint(minZ, maxZ);
  let radius: number = 0;
  for (let v: number = 0; v < vertexCount; ++v) {
    const dx: number = gap(positions[3 * v]!, cx);
    const dy: number = gap(positions[3 * v + 1]!, cy);
    const dz: number = gap(positions[3 * v + 2]!, cz);
    if (Math.max(dx, dy, dz) === Infinity) {
      radius = Infinity;
      break;
    }
    radius = Math.max(radius, hypotBinary64(dx, dy, dz));
  }
  // Widen the maximum once for the length routine's three-ulp allowance.
  if (radius > 0)
    for (let i: number = 0; i < 3; ++i)
      radius = radius >= Number.MAX_VALUE ? Infinity : adjacentFloat64(radius, true);
  return {
    min: { x: minX, y: minY, z: minZ },
    max: { x: maxX, y: maxY, z: maxZ },
    sphere: {
      center: { x: cx, y: cy, z: cz },
      radius,
    },
  };
}
