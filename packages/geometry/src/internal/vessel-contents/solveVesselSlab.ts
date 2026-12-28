import type { IVesselFaces } from "./IVesselFaces";
import type { IVesselSweep } from "./IVesselSweep";

/**
 * Give the volume below a plane between two neighbouring levels as a cubic of its height above the lower one.
 *
 * Counting from the slab instead of from the foot of the vessel loses no digits to cancellation.
 *
 * @param slab Which level lies below it.
 * @returns `c0 + c1 u + c2 u^2 + c3 u^3` cubic metres for `u` from 0 to `dz` metres above `zLo`.
 */
export function solveVesselSlab(
  { corners }: IVesselFaces,
  { heights, levels, shown, cubics, low, invSpan }: IVesselSweep,
  slab: number,
): {
  readonly c0: number;
  readonly c1: number;
  readonly c2: number;
  readonly c3: number;
  readonly dz: number;
  readonly zLo: number;
} {
  const zLo: number = levels[slab]!;
  const zHi: number = levels[slab + 1]!;
  const dz: number = zHi - zLo;
  if (cubics !== undefined && low !== undefined && invSpan !== undefined) {
    const base: number = 4 * slab;
    const a0: number = cubics[base]!;
    const a1: number = cubics[base + 1]!;
    const a2: number = cubics[base + 2]!;
    const a3: number = cubics[base + 3]!;
    const s0: number = (zLo - low) * invSpan;
    const inv2: number = invSpan * invSpan;
    const c0: number = a0 + s0 * (a1 + s0 * (a2 + s0 * a3));
    const c1: number = (a1 + s0 * (2 * a2 + 3 * s0 * a3)) * invSpan;
    const c2: number = (a2 + 3 * s0 * a3) * inv2;
    const c3: number = a3 * inv2 * invSpan;
    return { c0, c1, c2, c3, dz, zLo };
  }
  let c0: number = 0;
  let c1: number = 0;
  let c2: number = 0;
  let c3: number = 0;
  for (let t: number = 0; t < shown.length; ++t) {
    const area: number = shown[t]!;
    if (area === 0) continue;
    let z0: number = heights[corners[3 * t]!]!;
    let z1: number = heights[corners[3 * t + 1]!]!;
    let z2: number = heights[corners[3 * t + 2]!]!;
    if (z0 > z1) {
      const tmp: number = z0;
      z0 = z1;
      z1 = tmp;
    }
    if (z1 > z2) {
      const tmp: number = z1;
      z1 = z2;
      z2 = tmp;
    }
    if (z0 > z1) {
      const tmp: number = z0;
      z0 = z1;
      z1 = tmp;
    }
    if (z0 >= zHi) continue;
    const w: number = -area;
    if (z2 <= zLo) {
      c0 += w * (zLo - (z0 + z1 + z2) / 3);
      c1 += w;
    } else if (z1 >= zHi) {
      const d: number = zLo - z0;
      const k0: number = w / (3 * (z2 - z0) * (z1 - z0));
      c0 += k0 * d * d * d;
      c1 += 3 * k0 * d * d;
      c2 += 3 * k0 * d;
      c3 += k0;
    } else {
      c0 += w * (zLo - (z0 + z1 + z2) / 3);
      c1 += w;
      const d: number = zLo - z2;
      const k2: number = -w / (3 * (z2 - z1) * (z2 - z0));
      c0 += k2 * d * d * d;
      c1 += 3 * k2 * d * d;
      c2 += 3 * k2 * d;
      c3 += k2;
    }
  }
  return { c0, c1, c2, c3, dz: zHi - zLo, zLo };
}
