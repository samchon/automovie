import type {
  AutoMovieBernsteinGrid64,
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

/**
 * Split a 4x4 bicubic Bernstein control grid at midpoint `0.5` along `u` or `v`
 * by direct scalar de Casteljau halving (zero intermediate column/row map arrays).
 */
export function splitBicubicGridHalf64(
  grid: AutoMovieBernsteinGrid64,
  alongU: boolean,
): [AutoMovieBernsteinGrid64, AutoMovieBernsteinGrid64] {
  if (alongU) {
    const left: AutoMovieBernsteinGrid64 = new Array(4);
    const right: AutoMovieBernsteinGrid64 = new Array(4);
    for (let r: number = 0; r < 4; ++r) {
      const row = grid[r]!;
      const p0 = row[0]!;
      const p1 = row[1]!;
      const p2 = row[2]!;
      const p3 = row[3]!;
      const a0x = p0[0], a0y = p0[1], a0z = p0[2];
      const a1x = p1[0], a1y = p1[1], a1z = p1[2];
      const a2x = p2[0], a2y = p2[1], a2z = p2[2];
      const a3x = p3[0], a3y = p3[1], a3z = p3[2];
      const m01x = a0x + 0.5 * (a1x - a0x);
      const m01y = a0y + 0.5 * (a1y - a0y);
      const m01z = a0z + 0.5 * (a1z - a0z);
      const m12x = a1x + 0.5 * (a2x - a1x);
      const m12y = a1y + 0.5 * (a2y - a1y);
      const m12z = a1z + 0.5 * (a2z - a1z);
      const m23x = a2x + 0.5 * (a3x - a2x);
      const m23y = a2y + 0.5 * (a3y - a2y);
      const m23z = a2z + 0.5 * (a3z - a2z);
      const q0x = m01x + 0.5 * (m12x - m01x);
      const q0y = m01y + 0.5 * (m12y - m01y);
      const q0z = m01z + 0.5 * (m12z - m01z);
      const q1x = m12x + 0.5 * (m23x - m12x);
      const q1y = m12y + 0.5 * (m23y - m12y);
      const q1z = m12z + 0.5 * (m23z - m12z);
      const midx = q0x + 0.5 * (q1x - q0x);
      const midy = q0y + 0.5 * (q1y - q0y);
      const midz = q0z + 0.5 * (q1z - q0z);
      left[r] = [
        [a0x, a0y, a0z],
        [m01x, m01y, m01z],
        [q0x, q0y, q0z],
        [midx, midy, midz],
      ];
      right[r] = [
        [midx, midy, midz],
        [q1x, q1y, q1z],
        [m23x, m23y, m23z],
        [a3x, a3y, a3z],
      ];
    }
    return [left, right];
  }
  const r0 = grid[0]!;
  const r1 = grid[1]!;
  const r2 = grid[2]!;
  const r3 = grid[3]!;
  const left: AutoMovieBernsteinGrid64 = [
    new Array<AutoMovieVector3Tuple>(4),
    new Array<AutoMovieVector3Tuple>(4),
    new Array<AutoMovieVector3Tuple>(4),
    new Array<AutoMovieVector3Tuple>(4),
  ];
  const right: AutoMovieBernsteinGrid64 = [
    new Array<AutoMovieVector3Tuple>(4),
    new Array<AutoMovieVector3Tuple>(4),
    new Array<AutoMovieVector3Tuple>(4),
    new Array<AutoMovieVector3Tuple>(4),
  ];
  for (let c: number = 0; c < 4; ++c) {
    const p0 = r0[c]!;
    const p1 = r1[c]!;
    const p2 = r2[c]!;
    const p3 = r3[c]!;
    const a0x = p0[0], a0y = p0[1], a0z = p0[2];
    const a1x = p1[0], a1y = p1[1], a1z = p1[2];
    const a2x = p2[0], a2y = p2[1], a2z = p2[2];
    const a3x = p3[0], a3y = p3[1], a3z = p3[2];
    const m01x = a0x + 0.5 * (a1x - a0x);
    const m01y = a0y + 0.5 * (a1y - a0y);
    const m01z = a0z + 0.5 * (a1z - a0z);
    const m12x = a1x + 0.5 * (a2x - a1x);
    const m12y = a1y + 0.5 * (a2y - a1y);
    const m12z = a1z + 0.5 * (a2z - a1z);
    const m23x = a2x + 0.5 * (a3x - a2x);
    const m23y = a2y + 0.5 * (a3y - a2y);
    const m23z = a2z + 0.5 * (a3z - a2z);
    const q0x = m01x + 0.5 * (m12x - m01x);
    const q0y = m01y + 0.5 * (m12y - m01y);
    const q0z = m01z + 0.5 * (m12z - m01z);
    const q1x = m12x + 0.5 * (m23x - m12x);
    const q1y = m12y + 0.5 * (m23y - m12y);
    const q1z = m12z + 0.5 * (m23z - m12z);
    const midx = q0x + 0.5 * (q1x - q0x);
    const midy = q0y + 0.5 * (q1y - q0y);
    const midz = q0z + 0.5 * (q1z - q0z);
    (left[0] as AutoMovieBernsteinPolynomial64)[c] = [a0x, a0y, a0z];
    (left[1] as AutoMovieBernsteinPolynomial64)[c] = [m01x, m01y, m01z];
    (left[2] as AutoMovieBernsteinPolynomial64)[c] = [q0x, q0y, q0z];
    (left[3] as AutoMovieBernsteinPolynomial64)[c] = [midx, midy, midz];
    (right[0] as AutoMovieBernsteinPolynomial64)[c] = [midx, midy, midz];
    (right[1] as AutoMovieBernsteinPolynomial64)[c] = [q1x, q1y, q1z];
    (right[2] as AutoMovieBernsteinPolynomial64)[c] = [m23x, m23y, m23z];
    (right[3] as AutoMovieBernsteinPolynomial64)[c] = [a3x, a3y, a3z];
  }
  return [left, right];
}
