/**
 * Evaluate one seamless 3D cellular freckle sample in a single hash lookup.
 *
 * Ported from the bounded 1-cell freckle law in
 * `SamG-Coder/HumanGenProc@63a1591eea999e4c18aa57abc78348ad09da1212`
 * (`crates/body-render/src/colour.wgsl:82-98`, MIT License, Copyright (c) 2026
 * SamG-Coder and contributors). Each cubic voxel of edge `cellSizeM` holds at
 * most one spot whose centre lies in `[0.28, 0.72]^3` and whose radius lies in
 * `[0.09, 0.26]`, so `centre ± radius` stays strictly inside `[0.02, 0.98]^3`
 * and never crosses a voxel boundary. This eliminates cell-seam artifacts in 1
 * hash lookup instead of a 27-neighbour Worley loop.
 *
 * @param x Rest position X, metres.
 * @param y Rest position Y, metres.
 * @param z Rest position Z, metres.
 * @param seed Unsigned 32-bit seed.
 * @param occupancy Probability that a voxel carries a spot, in `[0, 1]`.
 * @param cellSizeM Cubic voxel edge length, metres; defaults to `0.0042` m (4.2 mm).
 * @returns Smooth spot coverage in `[0, 1]`.
 */
export function sampleHumanBoundedFreckle(
  x: number,
  y: number,
  z: number,
  seed: number,
  occupancy: number = 0.5,
  cellSizeM: number = 0.0042,
): number {
  const gx: number = x / cellSizeM;
  const gy: number = y / cellSizeM;
  const gz: number = z / cellSizeM;
  const cx: number = Math.floor(gx);
  const cy: number = Math.floor(gy);
  const cz: number = Math.floor(gz);
  if (hashCell(cx, cy, cz, seed) >= occupancy) return 0;
  const ox: number = 0.28 + 0.44 * hashCell(cx, cy, cz, seed + 17);
  const oy: number = 0.28 + 0.44 * hashCell(cx, cy, cz, seed + 31);
  const oz: number = 0.28 + 0.44 * hashCell(cx, cy, cz, seed + 47);
  const radius: number = 0.09 + 0.17 * hashCell(cx, cy, cz, seed + 67);
  const dx: number = gx - cx - ox;
  const dy: number = gy - cy - oy;
  const dz: number = gz - cz - oz;
  const d2: number = dx * dx + dy * dy + dz * dz;
  if (d2 >= radius * radius) return 0;
  const t: number = Math.sqrt(d2) / radius;
  const u: number = Math.min(1, Math.max(0, (t - 0.35) / 0.65));
  return 1 - u * u * (3 - 2 * u);
}

/** Deterministic 32-bit integer cell hash in `[0, 1)`. */
function hashCell(x: number, y: number, z: number, seed: number): number {
  let h: number =
    (Math.imul(x, 374761393) +
      Math.imul(y, 668265263) +
      Math.imul(z, 1442695041) +
      Math.imul(seed, 69069)) >>>
    0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
