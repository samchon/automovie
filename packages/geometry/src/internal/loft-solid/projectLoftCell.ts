import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { integerSqrt } from "../exact-polynomials/motionKeyFraction/integerSqrt";
import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";

/**
 * Report regular crossings of a ruled cell and return false for a singular section.
 *
 * Project onto the transverse plane without dividing by the axial component.
 * A common infinitesimal displacement (+epsilon, +epsilon squared) in that
 * plane chooses the same side of every shared edge, including a tip fan.
 */
export function projectLoftCell(
  positions: Float64Array,
  sections: Int32Array,
  slot: number,
  origin: AutoMovieVector3Tuple,
  direction: AutoMovieVector3Tuple,
  k: number,
  emit: (t: number, exit: boolean) => void,
): boolean {
  type Vertex = readonly [x: bigint, y: bigint, z: bigint];
  const x: number = (k + 1) % 3;
  const y: number = (k + 2) % 3;
  const values: number[] = [...origin, ...direction];
  for (let j: number = 0; j < 4; ++j) {
    const offset: number = 3 * sections[slot + j]!;
    values.push(positions[offset]!, positions[offset + 1]!, positions[offset + 2]!);
  }
  const grid: bigint[] = finiteBinary64Grid(values);
  const depth: bigint = grid[k + 3]!;
  const corners: Vertex[] = [];
  for (let j: number = 6; j < 18; j += 3) {
    const z: bigint = grid[j + k]! - grid[k]!;
    const a: bigint = (grid[j + x]! - grid[x]!) * depth - grid[x + 3]! * z;
    const b: bigint = (grid[j + y]! - grid[y]!) * depth - grid[y + 3]! * z;
    const last: Vertex | undefined = corners.at(-1);
    if (!last || last[0] !== a || last[1] !== b || last[2] !== z)
      corners.push([a, b, z]);
  }
  const first: Vertex = corners[0]!;
  const last: Vertex = corners.at(-1)!;
  if (first[0] === last[0] && first[1] === last[1] && first[2] === last[2])
    corners.pop();
  if (corners.length < 3) return false;

  function cross(a: Vertex, b: Vertex): bigint {
    return a[0] * b[1] - a[1] * b[0];
  }
  function owns(a: Vertex, b: Vertex, positive: boolean): boolean {
    return (a[1] > b[1] || (a[1] === b[1] && a[0] < b[0])) === positive;
  }
  function rounded(num: bigint, den: bigint): number {
    return roundMotionKeyFraction({
      numerator: den < 0n ? -num : num,
      denominator: den < 0n ? -den : den,
    });
  }
  function publish(t: number, positive: boolean): boolean {
    // A nonzero but tiny direction can put a crossing beyond binary64.
    if (Math.abs(t) === Infinity) return false;
    emit(t, positive === (depth > 0n));
    return true;
  }
  // A ruling parallel to the line and on it has no unique crossing.
  for (let i: number = 0; i < corners.length; ++i) {
    const a: Vertex = corners[i]!;
    const b: Vertex = corners[(i + 1) % corners.length]!;
    if (a[0] === 0n && a[1] === 0n && b[0] === 0n && b[1] === 0n) return false;
  }
  const a: Vertex = corners[0]!;
  const b: Vertex = corners[1]!;
  const c: Vertex = corners[2]!;
  if (corners.length === 3) {
    // A collapsed edge leaves a triangle. Its barycentric coordinates
    // include the pole itself, where the square parameterization is singular.
    const wa: bigint = cross(b, c);
    const wb: bigint = cross(c, a);
    const wc: bigint = cross(a, b);
    const area: bigint = wa + wb + wc;
    if (area === 0n) return wa !== 0n || wb !== 0n || wc !== 0n;
    const positive: boolean = area > 0n;
    if ((wa === 0n ? !owns(b, c, positive) : (wa > 0n) !== positive) ||
        (wb === 0n ? !owns(c, a, positive) : (wb > 0n) !== positive) ||
        (wc === 0n ? !owns(a, b, positive) : (wc > 0n) !== positive)) return true;
    return publish(
      rounded(wa * a[2] + wb * b[2] + wc * c[2], area * depth),
      positive,
    );
  }
  const l: Vertex = corners[3]!;
  const u: Vertex = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v: Vertex = [l[0] - a[0], l[1] - a[1], l[2] - a[2]];
  const w: Vertex = [c[0] - l[0] - u[0], c[1] - l[1] - u[1], c[2] - l[2] - u[2]];
  // For F=A+Bu+Cv+Duv, eliminate v by cross(A+Bu,C+Du) and u by
  // cross(B+Dv,A+Cv). Both derivatives equal det(Fu,Fv) at the hit.
  const au: bigint = cross(u, w);
  const av: bigint = cross(w, v);
  const bu: bigint = cross(u, v) + cross(a, w);
  const bv: bigint = cross(u, v) - cross(a, w);
  const cu: bigint = cross(a, v);
  const cv: bigint = cross(u, a);
  const discriminant: bigint = bu * bu - 4n * au * cu;
  if (discriminant < 0n) return true;
  if (discriminant === 0n) {
    // A repeated root outside the closed cell cannot make this section singular.
    const outside = (p: bigint, q: bigint, r: bigint): boolean =>
      p === 0n ? q === 0n && r !== 0n : q * p > 0n || (q + 2n * p) * p < 0n;
    return outside(au, bu, cu) || outside(av, bv, cv);
  }

  // Each coordinate is (r + s sqrt(discriminant)) / denominator.
  type Root = readonly [r: bigint, s: bigint, denominator: bigint];
  function coordinate(
    p: bigint, q: bigint, r: bigint, sign: bigint,
    low: Vertex, nextLow: Vertex, high: Vertex, nextHigh: Vertex,
  ): Root | null {
    if (p === 0n && (q > 0n) !== (sign > 0n)) return null;
    // Compare the root with each endpoint before rounding. The sign of
    // sign * sqrt(D) - slope follows from D - slope squared for like signs.
    function side(t: bigint): bigint {
      if (p === 0n) return (-r - q * t) * q;
      const slope: bigint = q + 2n * p * t;
      return p * sign * (slope * sign <= 0n ? 1n : discriminant - slope * slope);
    }
    const start: bigint = side(0n);
    const end: bigint = side(1n);
    if (start < 0n || end > 0n) return null;
    if (start === 0n && !owns(low, nextLow, sign > 0n)) return null;
    if (end === 0n && !owns(high, nextHigh, sign > 0n)) return null;
    return p === 0n ? [-r, 0n, q] : [-q, sign, 2n * p];
  }
  let regular: boolean = true;
  let bits: bigint = 64n;
  let radical: bigint | undefined;
  function roundedDepth(m: bigint, n: bigint, den: bigint): number {
    if (n === 0n) return rounded(m, den);
    // Rationalize opposite signs, so the two radical endpoints enclose
    // the depth without losing the small difference to cancellation.
    const conjugate: bigint | null = m * n < 0n
      ? m * m - n * n * discriminant
      : null;
    const at = (root: bigint): number => conjugate === null
      ? rounded((m << bits) + n * root, den << bits)
      : rounded(conjugate << bits, den * ((m << bits) - n * root));
    for (;;) {
      const square: bigint = discriminant << (2n * bits);
      radical ??= integerSqrt(square);
      const depth: number = at(radical);
      // A perfect square gives an exact rational, including midpoint ties.
      // Otherwise the irrational depth cannot equal a dyadic midpoint, so
      // refinement eventually puts both endpoints in the same rounding bin.
      if (radical * radical === square || depth === at(radical + 1n)) return depth;
      bits *= 2n;
      radical = undefined;
    }
  }
  for (const sign of [-1n, 1n]) {
    const s: Root | null = coordinate(au, bu, cu, sign, l, a, b, c);
    if (!s) continue;
    const t: Root | null = coordinate(av, bv, cv, sign, a, b, c, l);
    if (!t) continue;
    const den: bigint = s[2] * t[2] * depth;
    const m: bigint = a[2] * s[2] * t[2] + u[2] * s[0] * t[2] + v[2] * t[0] * s[2] +
      w[2] * (s[0] * t[0] + s[1] * t[1] * discriminant);
    const n: bigint = u[2] * s[1] * t[2] + v[2] * t[1] * s[2] +
      w[2] * (s[0] * t[1] + s[1] * t[0]);
    if (!publish(roundedDepth(m, n, den), sign > 0n)) regular = false;
  }
  return regular;
}
