import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryExactPolynomialsOperations,
  AutoMovieGeometryOutwardIntervalOperations,
  AutoMovieGeometrySortedSearchOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedBody,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import { coordinateCubic } from "../motion-measuring/coordinateCubic";
import { coordinateKnots } from "../motion-measuring/coordinateKnots";
import { coordinateValue } from "../motion-measuring/coordinateValue";
import { existenceEdges } from "../motion-measuring/existenceEdges";
import { missingBody } from "../motion-measuring/missingBody";
import { sourceCubics } from "../motion-measuring/sourceCubics";
import type { ILeadBorder } from "./ILeadBorder";
import type { ILeadPlane } from "./ILeadPlane";

/**
 * A coordinate less what others make of it, where that is straight between some borders.
 *
 * Between two knots and two borders the difference is one cubic, so its range is exact.
 *
 * @param borders Places at which another plane can hold, or the seconds of
 *   their crossings for a single leader with an ordered table.
 * @param plane The plane that holds at some values of the leaders.
 */
export function sourceFollower(
  { motion }: IMeasureContext,
  number: number,
  follower: number,
  leaders: readonly number[],
  borders: readonly ILeadBorder[] | ((
    leader: Float64Array,
    duration: number,
  ) => readonly AutoMovieGeometryExactPolynomialsOperations.IGridRoot[]),
  plane: (values: readonly number[], change?: number) => ILeadPlane,
  interval: IAutoMovieMotionInterval,
  columnRange?: (curve: Float64Array, duration: number) => AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval,
): IMeasureSource {
  const body: IAutoMovieStagedBody = motion.bodies[number]!;
  const leading = (second: number): readonly Float64Array[] => leaders.map(
    (leader) => coordinateCubic(motion, body, leader, second),
  );
  const inside: readonly number[] = [...coordinateKnots(motion, body, [follower, ...leaders], interval), ...existenceEdges(body)]
    .filter((cut) => cut > interval.start && cut < interval.end);
  const knots: readonly number[] = sortSeconds([
    interval.start,
    ...inside,
    interval.end,
  ]);
  const unresolved: Map<number, number> = new Map();
  const crossings: readonly number[] = knots.slice(1).flatMap((to, index) => {
    const from: number = knots[index]!;
    const cubics: readonly Float64Array[] = leading(from);
    const roots: readonly AutoMovieGeometryExactPolynomialsOperations.IGridRoot[] = typeof borders === "function"
      ? borders(cubics[0]!, to - from)
      : borders.flatMap(({ weights, value }) => {
          const mixed: Float64Array = Float64Array.from([0, 1, 2, 3], (power) =>
            cubics.reduce(
              (sum, one, leader) => sum + weights[leader]! * one[power]!,
              0,
            ),
          );
          return AutoMovieGeometryExactPolynomialsOperations.encloseCubicLevel(mixed, to - from, value).interior;
        });
    return roots.flatMap((root) => {
      const absolute: AutoMovieGeometryExactPolynomialsOperations.IGridRoot = AutoMovieGeometryExactPolynomialsOperations.projectCubicRoot(root, from);
      const low: number = Math.max(from, absolute.start);
      const high: number = Math.min(to, absolute.end);
      if (low >= high) return low > from && low < to ? [low] : [];
      unresolved.set(low, Math.max(unresolved.get(low) ?? low, high));
      return [low, high];
    });
  });
  const cuts: readonly number[] = sortSeconds([...knots, ...crossings]);
  // Projection can cover several motion seconds when the two clock origins cancel.
  if (unresolved.size > 0) {
    let high: number = -Infinity;
    for (const second of cuts) {
      high = Math.max(high, unresolved.get(second) ?? -Infinity);
      if (high > second) unresolved.set(second, high);
    }
  }
  const crossesPlane = (start: number, end: number): boolean => {
    if (end <= start || unresolved.size === 0) return false;
    const index: number = AutoMovieGeometrySortedSearchOperations.searchSorted(cuts, start, "right") - 1;
    return (unresolved.get(cuts[index]!) ?? -Infinity) > start;
  };
  const source: IMeasureSource = sourceCubics(
    body.rig.coordinates[follower]!.unit, cuts, 0,
    (second, until) => {
      const absent = missingBody(body, second, "right", until);
      if (absent) return absent;
      const next: number = cuts[AutoMovieGeometrySortedSearchOperations.searchSorted(cuts, second, "right")] ?? second;
      const cubics: readonly Float64Array[] = leading(second);
      // One plane holds up to the next cut, and in the middle no border leaves two to choose from.
      const middle: number = crossesPlane(second, next) ? 0 : (next - second) / 2;
      const one = cubics[0]!;
      const { base, slopes, origin } = typeof borders === "function"
        ? plane([one[0]!], middle * (one[1]! + middle * (one[2]! + middle * one[3]!)))
        : plane(cubics.map((curve) => AutoMovieGeometryCubicPieceOperations.cubicValue(curve, 0, middle)));
      return coordinateCubic(motion, body, follower, second).map((
        value,
        power,
      ) => {
        if (power === 0 && origin)
          return value - (base + slopes[0]! * (one[0]! - origin[0]!));
        return value - (power === 0 ? base : 0) - slopes.reduce(
          (sum, slope, leader) => sum + slope * cubics[leader]![power]!, 0,
        );
      });
    },
    (second) => {
      const absent = missingBody(body, second, "left");
      if (absent) return absent;
      const values: readonly number[] = leaders.map((leader) => coordinateValue(motion, body, leader, second, "left"));
      const { base, slopes, origin } = plane(values);
      return coordinateValue(motion, body, follower, second, "left") - slopes.reduce((
        sum,
        slope,
        leader,
      ) => sum + slope * (values[leader]! - (origin?.[leader] ?? 0)), base);
    },
  );
  if (unresolved.size === 0) return source;
  const enclose: IMeasureSource["enclose"] = (start, end, before) => {
    if (!crossesPlane(start, end)) return source.enclose(start, end, before);
    const absent = missingBody(body, start, "right", end);
    if (absent) return absent;
    const first = source.read(start, "right");
    if (first.type === "open") return first;
    const last = source.read(end, "left");
    if (last.type === "open") return last;
    if (columnRange) {
      const duration: number = end - start;
      const { min, max } = AutoMovieGeometryCubicPieceOperations.cubicHullBounds(
        coordinateCubic(motion, body, follower, start), 0, duration,
      );
      try {
        const [a, b] = columnRange(leading(start)[0]!, duration);
        const [least, most] = AutoMovieGeometryOutwardIntervalOperations.addOutwardIntervals([min, max], [-b, -a]);
        return {
          ...first, last: last.first,
          least: Math.min(first.first, last.first, least),
          most: Math.max(first.first, last.first, most),
        };
      } catch (error) {
        // The directed sum or product can overflow an interval endpoint.
        if (!(error instanceof Error && error.message === "ordered enclosure is not representable")) throw error;
      }
    }
    return {
      type: "open", unresolved: true, halve: false,
      missing: "The leader changes planes between adjacent motion seconds.",
    };
  };
  return {
    ...source, enclose, crossesPlane,
    passes(start, end, bound, difference) {
      return crossesPlane(start, end) ? null : source.passes!(start, end, bound, difference);
    },
    localValue(start, offset) {
      if (offset > 0 && crossesPlane(start, Infinity)) return null;
      return source.localValue?.(start, offset) ?? null;
    },
    less(start, end, bound) {
      if (!crossesPlane(start, end)) return source.less!(start, end, bound);
      const range = enclose(start, end, null);
      if (range.type === "open") return [-Infinity, Infinity];
      const { min, max } = AutoMovieGeometryCubicPieceOperations.cubicHullBounds(bound, 0, end - start);
      try {
        return AutoMovieGeometryOutwardIntervalOperations.addOutwardIntervals([range.least, range.most], [-max, -min]);
      } catch (error) {
        // The difference may overflow even with two representable ranges.
        if (!(error instanceof Error && error.message === "ordered enclosure is not representable")) throw error;
        return [-Infinity, Infinity];
      }
    },
  };
}

function sortSeconds(seconds: readonly number[]): readonly number[] {
  return [...new Set(seconds)].sort((a, b) => a - b);
}
