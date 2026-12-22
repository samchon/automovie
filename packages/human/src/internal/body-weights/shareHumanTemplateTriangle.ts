/**
 * Barycentric coordinates of a triangle's point, by the two edge products of
 * libigl's `barycentric_coordinates`. The point lies on the triangle, so a
 * coordinate below zero is round-off and reads zero.
 *
 * @param positions Xyz triples.
 * @param corners The triangle's three vertices.
 * @param point The point on the triangle.
 * @param shares Receives the three coordinates.
 */
export function shareHumanTemplateTriangle(
  positions: Float64Array,
  corners: Int32Array,
  point: Float64Array,
  shares: Float64Array,
): void {
  const a: number = 3 * corners[0]!;
  const b: number = 3 * corners[1]!;
  const c: number = 3 * corners[2]!;
  const ox: number = positions[a]!;
  const oy: number = positions[a + 1]!;
  const oz: number = positions[a + 2]!;
  const v0x: number = positions[b]! - ox;
  const v0y: number = positions[b + 1]! - oy;
  const v0z: number = positions[b + 2]! - oz;
  const v1x: number = positions[c]! - ox;
  const v1y: number = positions[c + 1]! - oy;
  const v1z: number = positions[c + 2]! - oz;
  const v2x: number = point[0]! - ox;
  const v2y: number = point[1]! - oy;
  const v2z: number = point[2]! - oz;
  const d00: number = v0x * v0x + v0y * v0y + v0z * v0z;
  const d01: number = v0x * v1x + v0y * v1y + v0z * v1z;
  const d11: number = v1x * v1x + v1y * v1y + v1z * v1z;
  const d20: number = v2x * v0x + v2y * v0y + v2z * v0z;
  const d21: number = v2x * v1x + v2y * v1y + v2z * v1z;
  const scale: number = 1 / (d00 * d11 - d01 * d01);
  const second: number = Math.max(0, (d11 * d20 - d01 * d21) * scale);
  const third: number = Math.max(0, (d00 * d21 - d01 * d20) * scale);
  shares[0] = Math.max(0, 1 - second - third);
  shares[1] = second;
  shares[2] = third;
}
