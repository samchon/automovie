import type { IAutoMovieVector3 } from "@automovie/interface";

import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import type { IArcCell } from "../spatial-path/IArcCell";
import type { ISpatialPathTable } from "../spatial-path/ISpatialPathTable";
import { spanDerivative } from "../spatial-path/spanDerivative";
import { spatialFrame } from "../spatial-path/spatialFrame";
import * as V from "../vectors/vector3";

/** Clip the transported threshold to a run, including the seam only on a closed way. */
export function carrierBends(
  table: ISpatialPathTable, begin: number, end: number, offset: IAutoMovieVector3,
  level: boolean, point: (distance: number, coming?: boolean) => IAutoMovieVector3,
  tell: (reason: string) => void,
): IAutoMovieVector3[] {
  const { cells, length, closed } = table;
  const bends: IAutoMovieVector3[] = [];
  const reach: number = V.length(offset);
  const pending: number[] = [];
  let unresolved: boolean = false;
  if (closed && end <= begin) {
    clip(begin, length);
    if (begin < length && end > 0) bends.push(point(0));
    clip(0, end);
  } else clip(begin, end);
  return bends;

  function clip(from: number, to: number): void {
    let low: number = 0;
    let high: number = cells.length;
    while (low < high) {
      const mid: number = Math.floor((low + high) / 2);
      if (cells[mid]!.end <= from) low = mid + 1;
      else high = mid;
    }
    let previous: IArcCell["span"] | undefined;
    let stillStart: boolean = false;
    let stillEnd: boolean = false;
    let cubic: number = 0;
    for (let i: number = low; i < cells.length && cells[i]!.start < to; ++i) {
      const cell = cells[i]!;
      const { span } = cell;
      if (span !== previous) {
        previous = span;
        cubic = V.length(span.cubic);
        const linear: number = V.length(span.linear);
        // Match spanHeading at both knots. Recovering an end tangent from
        // three rounded coefficients can leave a nonzero residual at rest.
        const least: number = 1e-9 * (linear + 2 * V.length(span.quadratic) + 3 * cubic);
        stillStart = linear <= least;
        stillEnd = V.length(spanDerivative(span, 1)) <= least;
      }
      let a: number = Math.max(cell.start, from);
      const last: number = Math.min(cell.end, to);
      let splits: number = 8 * 53;
      pending.push(last);
      while (pending.length) {
        const b: number = pending.pop()!;
        const count = subdivisions(cell, a, b, stillStart, stillEnd, cubic);
        if (count === null) {
          const mid: number = a + (b - a) / 2;
          if (mid > a && mid < b && splits > 0) {
            --splits;
            pending.push(b, mid);
            continue;
          }
          if (!unresolved) tell("Cannot bound the carried edge between " + a + " and " + b + " m");
          unresolved = true;
        } else for (let k: number = 1; k < count; ++k)
          bends.push(point(a + (b - a) * (k / count)));
        if (b < last) bends.push(point(b));
        a = b;
      }
      // The heading reverses at a stationary knot. Keep the arriving edge
      // before the departing one, including a reversal at the closing seam.
      if (stillEnd && cell.end === last && cell.high === 1 && (closed || last < length)) {
        const incoming = point(last, true);
        if (V.distance(incoming, point(last)) > DRAWN_DEVIATION) bends.push(incoming);
      }
      if (cell.end < to) bends.push(point(cell.end));
    }
  }

  /** Bound chord error by h²/8 times the second derivative. Split where a denominator is uncertain. */
  function subdivisions(
    cell: IArcCell, a: number, b: number, stillStart: boolean, stillEnd: boolean, cubic: number,
  ): number | null {
    const { span, start, end, low, high } = cell;
    const rate: number = (high - low) / (end - start);
    const h: number = (b - a) * rate;
    const left: number = low + (a - start) * rate;
    const right: number = b === end ? high : low + (b - start) * rate;
    const middle: number = (left + right) / 2;
    const acceleration = (t: number): number => V.length(V.addScaled(
      V.scale(span.quadratic, 2), span.cubic, 6 * t,
    ));
    const bend: number = Math.max(acceleration(left), acceleration(right));
    const bank: number = Math.abs((span.endTilt - span.tilt) * Math.PI / 180 +
      table.closure / (length * rate) + cell.twist / (high - low)) / 2;
    if (bend === 0 && bank === 0) return 1;

    // A positive scalar cancels on normalization. Remove the vanishing
    // factors t and (1-t) from the quadratic velocity at stationary ends.
    const slope = stillStart
      ? stillEnd ? V.subtract(span.b, span.a) : V.addScaled(V.scale(span.quadratic, 2), span.cubic, 3 * middle)
      : stillEnd ? V.addScaled(span.linear, span.cubic, -3 * middle) : spanDerivative(span, middle);
    const change: number = stillStart && stillEnd ? 0 : stillStart || stillEnd ? 3 * cubic : bend;
    const speed: number = V.length(slope) - change * h / 2;
    if (speed <= change * h / 2) return null;
    const turn: number = change / speed;
    const turn2: number = (stillStart || stillEnd ? 0 : 6 * cubic / speed) + 3 * turn * turn;

    // The unnormalized shortest-arc quaternion has norm |u + v|.
    // Each subinterval still transports from the original cell tangent u.
    const norm: number = V.length(V.add(cell.tangent, V.normalize(slope))) - turn * h / 2;
    if (norm <= turn * h / 2) return null;
    let first: number = turn / norm;
    let second: number = turn2 / norm + 3 * first * first + 2 * bank * first + bank * bank;
    first += bank;
    if (level) {
      if (span.linear.y === 0 && span.quadratic.y === 0 && span.cubic.y === 0) {
        // With horizontal travel, levelling keeps just the heading, independent of bank.
        first = turn / 2;
        second = turn2 / 2 + first * first;
      } else {
        const { y, w } = spatialFrame(table, a + (b - a) / 2).rotation;
        const upright: number = Math.sqrt(y * y + w * w) - first * h / 2;
        if (upright <= first * h / 2) return null;
        first /= upright;
        second = second / upright + 3 * first * first;
      }
    }
    const curvature: number = bend + 2 * reach * (second + first * first);
    // Curvature derivatives can overflow to Infinity near singular tangents or banks.
    if (curvature === Infinity) return null;
    const count: number = Math.max(1, Math.ceil(h * Math.sqrt(curvature / (8 * DRAWN_DEVIATION))));
    return count <= MAX_CARRIER_SUBDIVISIONS ? count : null;
  }
}

/** Upper bound on uniform samples per unsplit cell before adaptive bisection isolates steep bends. */
const MAX_CARRIER_SUBDIVISIONS: number = 1024;
