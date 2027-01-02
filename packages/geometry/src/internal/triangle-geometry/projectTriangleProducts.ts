import type { IExactTriangleWitness } from "./IExactTriangleWitness";

/** Project from the six inner products. A support fan uses unit grid spacing. */
export function projectTriangleProducts(
  pp: bigint,
  pu: bigint,
  pv: bigint,
  uu: bigint,
  uv: bigint,
  vv: bigint,
  grid?: readonly bigint[],
): IExactTriangleWitness {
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
  const units: bigint = grid === undefined ? 1n : grid[9]!;
  return { s, t, divisor, residual, denominator: divisor * units * units };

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
