import type { IAutoMovieVector2 } from "@automovie/interface";

import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";

type Triangle = readonly [number, number, number];
type Points = readonly IAutoMovieVector2[];

/**
 * Choose the most drawable rows, preferring earlier rows on a tie. A missing
 * or rejected target contributes zero offset at its knot. Hence the only
 * possible endpoints of a piece are that row and the rest drawing.
 */
export function planFormIntervals(
  rest: Points,
  rows: readonly (Points | undefined)[],
  triangles: readonly Triangle[],
  boundary: (a: Points, b: Points) => boolean,
): ReadonlySet<number> {
  const known = new Map<Points, Map<Points, boolean>>();
  function compatible(a: Points, b: Points): boolean {
    if (a === rest && b === rest) return true;
    const prior = known.get(a)?.get(b) ?? known.get(b)?.get(a);
    if (prior !== undefined) return prior;
    const safe = triangles.every((tri) => staysPositive(a, b, tri)) && boundary(a, b);
    let matches = known.get(a);
    if (!matches) known.set(a, (matches = new Map()));
    matches.set(b, safe);
    return safe;
  }

  // The two suffix scores include the current knot. Save just the path
  // decisions for reconstruction, never the growing suffixes themselves.
  const choices: boolean[][] = [];
  let omitted = 0;
  let kept = -1;
  for (let i = rows.length - 1; i >= 0; --i) {
    const next = rows[i + 1];
    const decisions: boolean[] = [];
    choices[i] = decisions;
    const score = (points: Points, keep: boolean): number => {
      const fallback = i + 1 === rows.length || compatible(points, rest) ? omitted : -1;
      const retain = next && kept >= 0 && compatible(points, next) ? kept : -1;
      decisions[Number(keep)] = retain >= 0 && retain >= fallback;
      const best = Math.max(fallback, retain);
      return best < 0 ? -1 : best + Number(keep);
    };
    const current = rows[i];
    const withRow = current && compatible(current, current) ? score(current, true) : -1;
    omitted = score(rest, false);
    kept = withRow;
  }
  const admitted = new Set<number>();
  let keep = kept >= omitted;
  for (let i = 0; i < rows.length; ++i) {
    if (keep) admitted.add(i);
    keep = choices[i]![Number(keep)]!;
  }
  return admitted;
}

/**
 * With u = t/(1-t) the doubled signed area has the sign of
 * A + B u + C u². For positive endpoints it stays positive on u >= 0
 * exactly when B >= 0 or B² < 4AC. Use a common dyadic unit before
 * subtraction so that a double root cannot round to a near miss.
 */
function staysPositive(a: Points, b: Points, [i, j, k]: Triangle): boolean {
  const values = [a[i]!, a[j]!, a[k]!, b[i]!, b[j]!, b[k]!]
    .flatMap(({ x, y }) => [decomposeFiniteBinary64(x), decomposeFiniteBinary64(y)]);
  let unit = Infinity;
  for (const { significand, exponent } of values)
    if (significand !== 0n) unit = Math.min(unit, exponent);
  const p = values.map(({ significand, exponent }) =>
    significand === 0n ? 0n : significand << BigInt(exponent - unit));
  const cross = (s: number, t: number): bigint =>
    (p[s + 2]! - p[s]!) * (p[t + 5]! - p[t + 1]!) -
    (p[s + 3]! - p[s + 1]!) * (p[t + 4]! - p[t]!);
  const start = cross(0, 0);
  const end = cross(6, 6);
  const mixed = cross(0, 6) + cross(6, 0);
  return start > 0n && end > 0n &&
    (mixed >= 0n || mixed * mixed < 4n * start * end);
}
