import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import type { ILoftExactWitness } from "./ILoftExactWitness";
import type { ILoftSolid } from "./ILoftSolid";

/**
 * Resolve an uncertain triangle projection on the grid of the original points.
 *
 * Keep the squared residual as a quotient until the closest feature is
 * known. Rounding shares before measuring can move an interior point off
 * the face by more than the entire search radius.
 *
 * @reference [Eberly](https://www.geometrictools.com/Documentation/DistancePoint3Triangle3.pdf): minimum on the face or its edges
 * @reference [Shewchuk](https://www.cs.cmu.edu/~quake/robust.html): adaptive evaluation of uncertain determinants
 */
export function exactLoftWitness(
  { triangles, positions }: Pick<ILoftSolid, "positions" | "triangles">,
  index: number,
  x: number,
  y: number,
  z: number,
): ILoftExactWitness {
  const a: number = 3 * triangles[3 * index]!;
  const b: number = 3 * triangles[3 * index + 1]!;
  const c: number = 3 * triangles[3 * index + 2]!;
  const grid: bigint[] = finiteBinary64Grid([
    x,
    y,
    z,
    positions[b]!,
    positions[b + 1]!,
    positions[b + 2]!,
    positions[c]!,
    positions[c + 1]!,
    positions[c + 2]!,
    1,
    positions[a]!,
    positions[a + 1]!,
    positions[a + 2]!,
  ]);
  for (let i: number = 0; i < 9; ++i) grid[i] = grid[i]! - grid[10 + i % 3]!;
  const pp: bigint = dot(0, 0);
  const pu: bigint = dot(0, 3);
  const pv: bigint = dot(0, 6);
  const uu: bigint = dot(3, 3);
  const uv: bigint = dot(3, 6);
  const vv: bigint = dot(6, 6);
  let divisor: bigint = uu * vv - uv * uv;
  let s: bigint = vv * pu - uv * pv;
  let t: bigint = uu * pv - uv * pu;
  let residual: bigint = pp * divisor - pu * s - pv * t;
  if (divisor === 0n || s < 0n || t < 0n || s + t > divisor) {
    divisor = 1n;
    s = 0n;
    t = 0n;
    residual = pp;
    edge(0, uu, pu, pp);
    edge(1, vv, pv, pp);
    edge(2, uu - 2n * uv + vv, uu - uv + pv - pu, pp + uu - 2n * pu);
  }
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
