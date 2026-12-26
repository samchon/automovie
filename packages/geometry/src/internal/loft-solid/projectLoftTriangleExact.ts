import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";
import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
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
export function projectLoftTriangleExact(
  { triangles, positions }: ILoftSolid,
  index: number,
  x: number,
  y: number,
  z: number,
  shared: Float64Array | undefined,
  byLength: boolean,
): number {
  const a: number = 3 * triangles[3 * index]!;
  const b: number = 3 * triangles[3 * index + 1]!;
  const c: number = 3 * triangles[3 * index + 2]!;
  const grid: bigint[] = finiteBinary64Grid([
    x, y, z,
    positions[b]!, positions[b + 1]!, positions[b + 2]!,
    positions[c]!, positions[c + 1]!, positions[c + 2]!,
    1, positions[a]!, positions[a + 1]!, positions[a + 2]!,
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
  if (shared !== undefined) {
    shared[1] = divide(s, divisor, 0);
    shared[2] = divide(t, divisor, 0);
  }
  if (residual === 0n) return 0;
  const units: bigint = grid[9]!;
  const denominator: bigint = divisor * units * units;
  if (!byLength) return divide(residual, denominator, 0);
  // Normalize the square before taking its root. Only the final length
  // has to fit between the smallest and largest binary64 exponents.
  const bits: number = residual.toString(2).length - denominator.toString(2).length;
  const exponent: number = Math.max(-1074, Math.min(1023, Math.floor(bits / 2)));
  return Math.sqrt(divide(residual, denominator, -2 * exponent)) * powerOfTwo(exponent);

  function dot(i: number, j: number): bigint {
    return grid[i]! * grid[j]! + grid[i + 1]! * grid[j + 1]! + grid[i + 2]! * grid[j + 2]!;
  }

  function divide(top: bigint, bottom: bigint, exponent: number): number {
    return roundDyadicQuotient({ significand: top, exponent }, { significand: bottom, exponent: 0 });
  }

  function edge(index: 0 | 1 | 2, square: bigint, along: bigint, offset: bigint): void {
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
