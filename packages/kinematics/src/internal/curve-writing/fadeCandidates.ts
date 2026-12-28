import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPolynomialRootsOperations,
} from "@automovie/geometry";

/**
 * List candidate return durations for `fadeSecond` from linear course-acceleration segments.
 *
 * Contiguous identical constant-acceleration segments share one affine total acceleration
 * across their combined span, so merging them leaves every active constraint boundary exact
 * while collapsing repeated pieces to O(1) root solves. Degenerate linear (`c = d = 0`) and
 * quadratic (`d = 0` or `a = 0`) boundary equations use closed-form roots directly.
 */
export function fadeCandidates(
  lines: readonly {
    readonly start: number;
    readonly end: number;
    readonly from: number;
    readonly to: number;
  }[],
  value: number,
  rate: number,
  limit: number,
  leastSpan: number,
  longest: number,
): readonly number[] {
  const merged: { start: number; end: number; from: number; to: number }[] = [];
  for (const line of lines) {
    const last = merged.at(-1);
    if (
      last !== undefined &&
      last.end === line.start &&
      last.from === last.to &&
      line.from === line.to &&
      last.to === line.from
    ) {
      last.end = line.end;
      continue;
    }
    merged.push({ ...line });
  }
  const allowed = (base: number): number => Math.max(limit, Math.abs(base));
  const spansOf = (a: number, b: number, c: number, d: number): readonly number[] => {
    if (d === 0) {
      if (c === 0) return b !== 0 ? [-a / b] : [];
      return AutoMovieGeometryPolynomialRootsOperations.quadraticRoots(c, b, a);
    }
    if (a === 0) return AutoMovieGeometryPolynomialRootsOperations.quadraticRoots(d, c, b);
    return AutoMovieGeometryMath.polynomialUnitRoots([
      a,
      b * longest,
      c * longest * longest,
      d * longest * longest * longest,
    ]).map((share: number): number => share * longest);
  };
  const spans: number[] = [leastSpan, longest, ...spansOf(6 * value, 2 * rate, 0, 0)];
  const cross = (at: number, base: number): void => {
    for (const bound of [allowed(base), -allowed(base)])
      spans.push(...spansOf(12 * value * at, 6 * (rate * at - value), -4 * rate, base - bound));
  };
  let previous: number | undefined;
  for (const { start, end, from, to } of merged) {
    const slope: number = from === to ? 0 : (to - from) / (end - start);
    const origin: number = from === to ? from : from - slope * start;
    spans.push(
      start,
      ...spansOf(6 * value, 2 * rate, origin - limit, slope),
      ...spansOf(6 * value, 2 * rate, origin + limit, slope),
      ...spansOf(6 * value, 2 * rate, 2 * origin, 2 * slope),
    );
    if (previous !== from) cross(start, from);
    cross(end, to);
    previous = to;
  }
  return spans;
}
