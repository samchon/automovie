import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IPreparedReductionSurface } from "./IPreparedReductionSurface";

/**
 * Build per-triangle AABBs and unit face normals for one side of reduced-mesh
 * certification, returning `null` if any triangle has a degenerate or
 * non-finite normal.
 */
export function prepareReductionSurface(
  positions: ArrayLike<number>,
  verts: Int32Array,
  side: "source" | "reduced",
): IPreparedReductionSurface | null {
  const count: number = Math.floor(verts.length / 3);
  const aabb: Float64Array = new Float64Array(6 * count);
  const normals: Float64Array = new Float64Array(3 * count);
  for (let f: number = 0; f < count; ++f) {
    const f3: number = 3 * f;
    const a3: number = 3 * verts[f3]!;
    const b3: number = 3 * verts[f3 + 1]!;
    const c3: number = 3 * verts[f3 + 2]!;
    const ax: number = positions[a3]!;
    const ay: number = positions[a3 + 1]!;
    const az: number = positions[a3 + 2]!;
    const bx: number = positions[b3]!;
    const by: number = positions[b3 + 1]!;
    const bz: number = positions[b3 + 2]!;
    const cx: number = positions[c3]!;
    const cy: number = positions[c3 + 1]!;
    const cz: number = positions[c3 + 2]!;
    const b6: number = 6 * f;
    aabb[b6] = Math.min(ax, bx, cx);
    aabb[b6 + 1] = Math.min(ay, by, cy);
    aabb[b6 + 2] = Math.min(az, bz, cz);
    aabb[b6 + 3] = Math.max(ax, bx, cx);
    aabb[b6 + 4] = Math.max(ay, by, cy);
    aabb[b6 + 5] = Math.max(az, bz, cz);
    const e1x: number = bx - ax;
    const e1y: number = by - ay;
    const e1z: number = bz - az;
    const e2x: number = cx - ax;
    const e2y: number = cy - ay;
    const e2z: number = cz - az;
    const nx: number = e1y * e2z - e1z * e2y;
    const ny: number = e1z * e2x - e1x * e2z;
    const nz: number = e1x * e2y - e1y * e2x;
    const len: number = hypotBinary64(nx, ny, nz);
    // Cross-product norm can overflow to Infinity on huge coordinates.
    if (len > 0 && len < Infinity) {
      normals[f3] = nx / len;
      normals[f3 + 1] = ny / len;
      normals[f3 + 2] = nz / len;
    } else {
      return null;
    }
  }
  return { side, count, verts, aabb, normals };
}
