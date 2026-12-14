/**
 * Decode two signed 16-bit octahedral coordinates into a binary32 unit normal.
 *
 * Inverse of {@link skinOctahedralNormalEncode}, after Cigolle et al. (2014),
 * JCGT 3(2), listing 2. Components round to binary32 so preparation and archive
 * decode produce bit-identical normals.
 */
export function skinOctahedralNormalDecode(
  qx: number,
  qy: number,
): [number, number, number] {
  const ox: number = Math.max(-1, Math.min(1, qx / 32767));
  const oy: number = Math.max(-1, Math.min(1, qy / 32767));
  const z: number = 1 - Math.abs(ox) - Math.abs(oy);
  const t: number = Math.max(-z, 0);
  const x: number = ox + (ox >= 0 ? -t : t);
  const y: number = oy + (oy >= 0 ? -t : t);
  const length: number = Math.hypot(x, y, z) || 1;
  return [
    Math.fround(x / length),
    Math.fround(y / length),
    Math.fround(z / length),
  ];
}
