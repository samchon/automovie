import type { IExactTriangleWitness } from "./IExactTriangleWitness";

/** Project the query and two edges relative to corner A, all in common grid units. */
export function projectTriangleGrid(grid: readonly bigint[]): IExactTriangleWitness {
  const pp: bigint = dot(0, 0);
  const pu: bigint = dot(0, 3);
  const pv: bigint = dot(0, 6);
  const uu: bigint = dot(3, 3);
  const uv: bigint = dot(3, 6);
  const vv: bigint = dot(6, 6);
  let divisor: bigint = uu * vv - uv * uv;
  let s: bigint = vv * pu - uv * pv;
  let t: bigint = uu * pv - uv * pu;
  let residual: bigint;
  if (divisor === 0n || s < 0n || t < 0n || s + t > divisor) {
    divisor = 1n;
    s = 0n;
    t = 0n;
    residual = pp;
    // A is already a candidate. Changing getters can make vv negative
    // and reverse the comparison against an improvement on edge 0.
    if (pu > 0n) edge(0, uu, pu, pp);
    if (pv > 0n || vv < 0n) edge(1, vv, pv, pp);
    edge(2, uu - 2n * uv + vv, uu - uv + pv - pu, pp + uu - 2n * pu);
  } else residual = pp * divisor - pu * s - pv * t;
  const units: bigint = grid[9]!;
  return { s, t, divisor, residual, denominator: divisor * units * units };

  function dot(i: number, j: number): bigint {
    return grid[i]! * grid[j]! +
      grid[i +
      1]! * grid[j +
      1]! +
      grid[i +
      2]! * grid[j +
      2]!;
  }

  function edge(
    index: 0 | 1 | 2,
    square: bigint,
    along: bigint,
    offset: bigint,
  ): void {
    if (square === 0n) return;
    const share: bigint = along <= 0n ? 0n : along >= square ? square : along;
    const distance: bigint = offset * square + share * (share - 2n * along);
    // Keep the first edge on a tie, including when the triangle collapses.
    if (distance * divisor >= residual * square) return;
    s = index === 0 ? share : index === 1 ? 0n : square - share;
    t = index === 0 ? 0n : share;
    divisor = square;
    residual = distance;
  }
}
