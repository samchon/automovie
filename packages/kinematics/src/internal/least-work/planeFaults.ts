import { AutoMovieGeometryExactPolynomialsOperations } from "@automovie/geometry";

import type { ICubicBounds } from "./ICubicBounds";
import type { IFault } from "./IFault";
import { cubicFaults } from "./cubicFaults";
import { fillCells } from "./fillCells";

/**
 * Check a piecewise linear law over cubics. The roots of its plane borders
 * divide the local domain. A single border in a gap needs both possible
 * planes. Several borders can hide another plane between the two readings.
 */
export function planeFaults(
  start: number,
  seconds: number,
  borders: readonly AutoMovieGeometryExactPolynomialsOperations.IGridRoot[],
  lineAt: (from: number, inside: number) => Float64Array,
  bounds: ICubicBounds,
): IFault[] {
  const knots = new Set<number>([0, seconds]);
  const gaps = new Map<number, number>();
  for (const root of borders) {
    knots.add(root.start);
    knots.add(root.end);
    if (root.start < root.end) gaps.set(root.start, (gaps.get(root.start) ?? 0) + root.count);
  }
  const cuts = [...knots].sort((a, b) => a - b);
  if (seconds === 0) cuts.push(0);
  const faults: IFault[] = [];
  for (let i: number = 1; i < cuts.length; ++i) {
    const from = cuts[i - 1]!;
    const to = cuts[i]!;
    const length = to - from;
    const middle = length / 2;
    const check = (inside: number): IFault[] =>
      cubicFaults(lineAt(from, inside), start + from, length, bounds);
    // With no interior border we can select the plane on a clock
    // restarted at the left knot, even for adjacent original seconds.
    if (gaps.has(from) || (length > 0 && middle === 0)) {
      if ((gaps.get(from) ?? 0) <= 1 && check(0).length === 0 && check(length).length === 0) continue;
      const interval = AutoMovieGeometryExactPolynomialsOperations.projectCubicRoot({ start: from, end: to }, start);
      faults.push({
        interval, worst: null, weight: 0, remains: { value: 0, unit: bounds.unit },
        cells: fillCells(interval, () => 0),
      });
      continue;
    }
    for (const fault of check(middle)) {
      const offset = fault.worst === null ? null : fault.worst - start;
      if (start + from - start === from &&
        (start + to - start === to || (offset !== null && from <= offset && offset <= to))) {
        faults.push(fault);
        continue;
      }
      // Only the local origin is valid when a row change rounds onto a
      // different absolute second. The correction must not use that time.
      const interval = AutoMovieGeometryExactPolynomialsOperations.projectCubicRoot({ start: from, end: to }, start);
      faults.push({
        interval, worst: null, weight: fault.weight, remains: fault.remains,
        cells: fillCells(interval, () => fault.weight),
      });
    }
  }
  return faults;
}
