import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";
import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";
import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IPreparedReductionSurface } from "./IPreparedReductionSurface";

/**
 * Build per-triangle AABBs and unit face normals for one side of reduced-mesh
 * certification, returning `null` if any triangle has zero area.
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
    const xy: number = e1y * e2z;
    const xz: number = e1z * e2y;
    const yz: number = e1z * e2x;
    const yx: number = e1x * e2z;
    const zx: number = e1x * e2y;
    const zy: number = e1y * e2x;
    const scale: number = Math.max(
      Math.abs(xy), Math.abs(xz), Math.abs(yz), Math.abs(yx), Math.abs(zx), Math.abs(zy),
    );
    // Two translated factors, one product and one subtraction per minor.
    // For a stable direction require a surviving minor at least half the largest product scale.
    if (scale >= MINIMUM_NORMAL_BINARY64 && scale < Infinity) {
      const nx: number = xy - xz;
      const ny: number = yz - yx;
      const nz: number = zx - zy;
      const len: number = hypotBinary64(nx, ny, nz);
      if (len >= MINIMUM_NORMAL_BINARY64 && len < Infinity && Math.max(Math.abs(nx), Math.abs(ny), Math.abs(nz)) >= scale / 2) {
        normals[f3] = nx / len;
        normals[f3 + 1] = ny / len;
        normals[f3 + 2] = nz / len;
        continue;
      }
    }
    const grid: bigint[] = finiteBinary64Grid([ax, ay, az, bx, by, bz, cx, cy, cz]);
    for (let i: number = 3; i < 9; ++i) grid[i] = grid[i]! - grid[i % 3]!;
    const exact: bigint[] = [
      grid[4]! * grid[8]! - grid[5]! * grid[7]!,
      grid[5]! * grid[6]! - grid[3]! * grid[8]!,
      grid[3]! * grid[7]! - grid[4]! * grid[6]!,
    ];
    const abs = (v: bigint): bigint => v < 0n ? -v : v;
    const largest: bigint = exact.reduce((m, v) => abs(v) > m ? abs(v) : m, 0n);
    if (largest === 0n) return null;
    const scaled: number[] = exact.map((v) => (v < 0n ? -1 : 1) * roundDyadicQuotient(
      { significand: abs(v), exponent: 0 },
      { significand: largest, exponent: 0 },
    ));
    const length: number = hypotBinary64(scaled[0]!, scaled[1]!, scaled[2]!);
    for (let i: number = 0; i < 3; ++i) normals[f3 + i] = scaled[i]! / length;
  }
  return { side, count, verts, aabb, normals };
}
