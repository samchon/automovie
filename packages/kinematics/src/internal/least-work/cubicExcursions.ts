import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryExactPolynomialsOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import type { ICubicExcursion } from "./ICubicExcursion";
import type { ICubicOperands } from "./ICubicOperands";

/**
 * Open components of a cubic outside its bounds, in local order.
 * Only a reading on the inner side of both root brackets is a witness.
 * A clock gap still carries the local extremum and all root counts.
 */
export function cubicExcursions(
  coefficients: Float64Array,
  start: number,
  seconds: number,
  least: number,
  most: number,
  whole = AutoMovieGeometryCubicPieceOperations.cubicRange(coefficients, 0, 0, seconds),
  original?: ICubicOperands,
): readonly ICubicExcursion[] {
  const found: ICubicExcursion[] = [];
  const end: number = start + seconds;
  const c0: number = coefficients[0]!;
  const c1: number = coefficients[1]!;
  const c2: number = coefficients[2]!;
  const c3: number = coefficients[3]!;
  const { overflowsBinary64 } = AutoMovieGeometryMath;
  // A rounded difference can be flat while the exact operands still cross.
  // Check the original value or first derivative against a literal zero curve.
  if (original?.bound && c1 === 0 && c2 === 0 && c3 === 0 &&
      seconds > 0 && start < end && least <= most && !overflowsBinary64(c0)) {
    const { curve, bound, order = 0 } = original;
    if (order <= 1 && curve[order] === c0 && (order === 1 || curve[1] === 0) &&
        curve[2] === 0 && curve[3] === 0 &&
        bound[0] === 0 && bound[1] === 0 && bound[2] === 0 && bound[3] === 0) {
      if (least <= c0 && c0 <= most) return [];
      const above = c0 > most;
      // Preserve signed-zero witnesses and overflow findings on the exact path.
      if (c0 !== 0 && !overflowsBinary64(c0 - (above ? most : least)))
        return [{ interval: { start, end }, from: 0, to: seconds, above, value: c0, worst: start }];
    }
  }
  let hullSafe: boolean = false;
  let hullMin: number = 0;
  let hullMax: number = 0;
  let hullMag: number = 0;
  const isConstantDirect: boolean =
    original === undefined && c1 === 0 && c2 === 0 && c3 === 0;
  if (original === undefined && !isConstantDirect && seconds >= 0) {
    const t1: number = c1 * seconds;
    const t2: number = c2 * seconds * seconds;
    const t3: number = c3 * seconds * seconds * seconds;
    const mag: number =
      Math.abs(c0) + Math.abs(t1) + Math.abs(t2) + Math.abs(t3);
    if (!overflowsBinary64(mag)) {
      const b1: number = c0 + t1 / 3;
      const b2: number = c0 + (2 * t1 + t2) / 3;
      const b3: number = c0 + t1 + t2 + t3;
      hullMin = Math.min(c0, b1, b2, b3);
      hullMax = Math.max(c0, b1, b2, b3);
      hullMag = mag;
      hullSafe = true;
    }
  }
  const hasTurns: boolean = original === undefined
    ? c2 !== 0 || c3 !== 0
    : ((original.order ?? 0) === 0
        ? original.curve[2] !== 0 || original.curve[3] !== 0
        : (original.order ?? 0) === 1
          ? original.curve[3] !== 0
          : false) ||
      (original.bound !== undefined &&
        (original.bound[2] !== 0 || original.bound[3] !== 0));
  const read = (offset: number): number => original
    ? [AutoMovieGeometryCubicPieceOperations.cubicValue, AutoMovieGeometryCubicPieceOperations.cubicRate, AutoMovieGeometryCubicPieceOperations.cubicAcceleration][original.order ?? 0]!(original.curve, 0, offset) -
      (original.bound ? AutoMovieGeometryCubicPieceOperations.cubicValue(original.bound, 0, offset) : 0)
    : AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, 0, offset);
  let turns: readonly AutoMovieGeometryExactPolynomialsOperations.IGridRoot[] | undefined;
  if (most < Infinity) collect(most, 1);
  if (least > -Infinity) collect(least, -1);
  return found.sort((a, b) => a.from - b.from);

  function collect(level: number, direction: number): void {
    if (isConstantDirect) {
      if (
        !overflowsBinary64(c0) &&
        !overflowsBinary64(level) &&
        direction * (c0 - level) <= 0
      )
        return;
    } else if (hullSafe && !overflowsBinary64(level)) {
      const pad: number = 32 * Number.EPSILON * (hullMag + Math.abs(level));
      if (!overflowsBinary64(pad)) {
        if (direction > 0 && hullMax < level - pad) return;
        if (direction < 0 && hullMin > level + pad) return;
      }
    }
    const roots = AutoMovieGeometryExactPolynomialsOperations.encloseCubicLevel(
      original?.curve ?? coefficients, seconds, level, 0, 0, original?.bound, original?.order,
    );
    let previous: AutoMovieGeometryExactPolynomialsOperations.IGridRoot | undefined;
    let sign: number = roots.afterStart;
    for (const root of roots.interior) {
      if (sign * direction > 0) add(previous, root);
      if (root.count > 1) add(root, root);
      previous = root;
      sign = root.after;
    }
    if (sign * direction > 0) add(previous, undefined);

    function add(left: AutoMovieGeometryExactPolynomialsOperations.IGridRoot | undefined, right: AutoMovieGeometryExactPolynomialsOperations.IGridRoot | undefined): void {
      const from: number = left?.start ?? 0;
      const to: number = right?.end ?? seconds;
      const low = left && AutoMovieGeometryExactPolynomialsOperations.projectCubicRoot(left, start);
      const high = right && AutoMovieGeometryExactPolynomialsOperations.projectCubicRoot(right, start);
      const interval = { start: Math.max(start, low?.start ?? start), end: Math.min(end, high?.end ?? end) };
      const range = from === 0 && to === seconds ? whole : AutoMovieGeometryCubicPieceOperations.cubicRange(coefficients, 0, from, to);
      const offset: number = direction > 0 ? range.greatestAt : range.leastAt;
      const candidates = new Set<number>([interval.start, interval.end]);
      const include = (point: { readonly start: number; readonly end: number }): void => {
        const projected = AutoMovieGeometryExactPolynomialsOperations.projectCubicRoot(point, start);
        candidates.add(projected.start);
        candidates.add(projected.end);
      };
      // An end of the piece is its own second on the clock. The elapsed time is
      // rounded, so projecting it could name the second just before the knot.
      if (offset > 0 && offset < seconds) include({ start: offset, end: offset });
      if (hasTurns) {
        turns ??= AutoMovieGeometryExactPolynomialsOperations.encloseCubicLevel(
          original?.curve ?? coefficients, seconds, 0, 0, 1, original?.bound, original?.order,
        ).interior;
        for (const turn of turns)
          if (from <= turn.end && turn.start <= to) include(turn);
      }
      let worst: number | null = null;
      const localValue: number = read(offset);
      let value: number = localValue;
      // Test both neighbours, including an endpoint beside a hidden turn.
      for (const at of candidates) {
        if (at < interval.start || at > interval.end ||
          (low && (at <= low.start || at < low.end)) ||
          (high && (at >= high.end || at > high.start)) ||
          (at === start && direction * roots.atStart <= 0) ||
          (at === end && direction * roots.atEnd <= 0)) continue;
        const actual: number = read(at - start);
        // An overflowing evaluation has no finite report magnitude.
        if (AutoMovieGeometryMath.overflowsBinary64(actual) ||
          AutoMovieGeometryMath.overflowsBinary64(actual - level) || direction * (actual - level) <= 0) continue;
        if (worst === null || direction * (actual - value) > 0 || (actual === value && at < worst)) {
          worst = at;
          value = actual;
        }
      }
      const component = { interval, from, to, worst, value, above: direction > 0 };
      // A readable violation can coexist with a stronger hidden extremum.
      // Retain it for the proof without assigning its size to the witness.
      const hidden: boolean = start + offset - start !== offset && direction * (localValue - value) > 0;
      if (worst !== null && !hidden)
        found.push(component);
      else found.push({
        ...component,
        local: {
          start, duration: seconds, side: direction > 0 ? "most" : "least",
          signs: [roots.atStart, roots.afterStart, roots.atEnd], crossings: roots.interior,
          ...((left && left === right) || direction * (localValue - level) <= 0 ||
            AutoMovieGeometryMath.overflowsBinary64(localValue - level)
            ? {} : { extreme: [offset, localValue - level, localValue] as const }),
        },
      });
    }
  }
}
