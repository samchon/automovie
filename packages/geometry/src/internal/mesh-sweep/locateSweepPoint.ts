import type {
  IAutoMovieLocateSweepPoint,
  IAutoMovieOrientedPlane,
  IAutoMovieVector3,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { bracketedBisection } from "../numeric-search/bracketedSearch/bracketedBisection";
import { bracketedMinimum } from "../numeric-search/bracketedSearch/bracketedMinimum";
import { nestedCoordinateRounding } from "../scalar-arithmetic/nestedCoordinateRounding";
import type { ILocateSweepPointBest } from "./ILocateSweepPointBest";

/** Locate a point relative to a direction-correspondence sweep. */
export function locateSweepPoint(
  props: IAutoMovieLocateSweepPoint.IProps,
): IAutoMovieLocateSweepPoint.IResult {
  const { surface, point, separation }: typeof props = props;
  if (surface.sweep.correspondence === "parameter")
    throw new Error("sweep point location requires direction correspondence");
  if (!Number.isFinite(separation) || separation <= 0)
    throw new Error("sweep point location requires a positive separation");
  function plane(u: number): number {
    const f: IAutoMovieOrientedPlane = surface.frame(u);
    return (
      (point.x - f.origin.x) * f.normal.x +
      (point.y - f.origin.y) * f.normal.y +
      (point.z - f.origin.z) * f.normal.z
    );
  }
  const candidates: number[] = [];
  // The sign change between two arguments, down to adjacent numbers.
  function cross(low: number, high: number): void {
    const side: number = Math.sign(plane(low));
    candidates.push(
      bracketedBisection(
        (u: number): boolean => Math.sign(plane(u)) === side,
        low,
        high,
        Number.MIN_VALUE,
        "middle",
      ),
    );
  }
  const intervals: number = Math.max(
    1,
    Math.ceil(surface.path.length / separation),
  );
  const values: number[] = Array.from(
    { length: intervals + 1 },
    (_: unknown, k: number): number => plane(k / intervals),
  );
  const rounding: number = nestedCoordinateRounding(
    Math.max(
      Math.abs(point.x),
      Math.abs(point.y),
      Math.abs(point.z),
      surface.path.length,
    ),
  );
  values.forEach((value: number, k: number): void => {
    const u: number = k / intervals;
    if (value === 0) {
      candidates.push(u);
      return;
    }
    const next: number | undefined = values[k + 1];
    if (next !== undefined && value * next < 0) cross(u, (k + 1) / intervals);
    // The planes come nearest to the point between two samples on one side:
    // they pass through it twice there, touch it or stay away.
    const before: number | undefined = values[k - 1];
    if (
      next === undefined ||
      before === undefined ||
      value * next <= 0 ||
      value * before <= 0 ||
      Math.abs(value) > Math.abs(before) ||
      Math.abs(value) > Math.abs(next)
    )
      return;
    const side: number = Math.sign(value);
    const low: number = (k - 1) / intervals;
    const high: number = (k + 1) / intervals;
    const nearest = bracketedMinimum(
      (at: number): number => side * plane(at),
      low,
      high,
      Number.EPSILON,
    );
    if (nearest.value < 0) {
      cross(low, nearest.at);
      cross(nearest.at, high);
    } else if (nearest.value <= rounding) candidates.push(nearest.at);
  });
  if (candidates.length === 0)
    candidates.push(
      Math.abs(values[0]!) <= Math.abs(values[intervals]!) ? 0 : 1,
    );
  let best: ILocateSweepPointBest | null = null;
  for (const u of candidates) {
    const f: IAutoMovieOrientedPlane = surface.frame(u);
    const d: IAutoMovieVector3 = {
      x: point.x - f.origin.x,
      y: point.y - f.origin.y,
      z: point.z - f.origin.z,
    };
    const x: number = d.x * f.x.x + d.y * f.x.y + d.z * f.x.z;
    const y: number = d.x * f.y.x + d.y * f.y.y + d.z * f.y.z;
    const turn: number = atan2Binary64(y, x) / (2 * Math.PI);
    const v: number = turn - Math.floor(turn);
    const offset: number = hypotBinary64(x, y) - surface.radius(u, v);
    if (best === null || Math.abs(offset) < Math.abs(best.offset))
      best = { u, v, offset };
  }
  return best!;
}
