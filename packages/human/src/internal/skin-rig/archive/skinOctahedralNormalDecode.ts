/**
 * Decode two signed 16-bit octahedral coordinates into a binary32 unit normal.
 *
 * Inverse of {@link skinOctahedralNormalEncode}, after Cigolle et al. (2014),
 * JCGT 3(2), listing 2. Clamping, the `L1` remainder and the lower-hemisphere
 * fold run in exact integer units scaled by `32767` before normalization so
 * equivalent folded borders and south-pole corners decode identically with
 * zero floating-point residual. Components round to binary32 so preparation
 * and archive decode produce bit-identical normals.
 */
export function skinOctahedralNormalDecode(
  qx: number,
  qy: number,
): [number, number, number] {
  const ix: number = Math.max(-32767, Math.min(32767, qx));
  const iy: number = Math.max(-32767, Math.min(32767, qy));
  const iz: number = 32767 - Math.abs(ix) - Math.abs(iy);
  const t: number = iz < 0 ? -iz : 0;
  const rx: number = ix + (ix >= 0 ? -t : t);
  const ry: number = iy + (iy >= 0 ? -t : t);
  const x: number = rx === 0 ? 0 : rx;
  const y: number = ry === 0 ? 0 : ry;
  const z: number = iz === 0 ? 0 : iz;
  const length: number = Math.hypot(x, y, z) || 1;
  return [
    Math.fround(x / length),
    Math.fround(y / length),
    Math.fround(z / length),
  ];
}
