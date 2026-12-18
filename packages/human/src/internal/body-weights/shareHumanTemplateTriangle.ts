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
  let d00: number = 0;
  let d01: number = 0;
  let d11: number = 0;
  let d20: number = 0;
  let d21: number = 0;
  for (let k: number = 0; k < 3; ++k) {
    const origin: number = positions[a + k]!;
    const v0: number = positions[b + k]! - origin;
    const v1: number = positions[c + k]! - origin;
    const v2: number = point[k]! - origin;
    d00 += v0 * v0;
    d01 += v0 * v1;
    d11 += v1 * v1;
    d20 += v2 * v0;
    d21 += v2 * v1;
  }
  const scale: number = 1 / (d00 * d11 - d01 * d01);
  const second: number = Math.max(0, (d11 * d20 - d01 * d21) * scale);
  const third: number = Math.max(0, (d00 * d21 - d01 * d20) * scale);
  shares[0] = Math.max(0, 1 - second - third);
  shares[1] = second;
  shares[2] = third;
}
