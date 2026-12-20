import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import type {
  IAutoMovieLocateSweepPoint,
  IAutoMovieSweepFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { bracketedBisection } from "../numeric-search/bracketedSearch/bracketedBisection";
import type { ILocateSweepPointBest } from "./ILocateSweepPointBest";
import { LOCATE_SWEEP_POINT_BISECTIONS } from "./LOCATE_SWEEP_POINT_BISECTIONS";
import { LOCATE_SWEEP_POINT_SAMPLES } from "./LOCATE_SWEEP_POINT_SAMPLES";

/** Locate a point relative to a direction-correspondence sweep. */
export function locateSweepPoint(
  props: IAutoMovieLocateSweepPoint.IProps,
): IAutoMovieLocateSweepPoint.IResult {
  const { surface, point }: typeof props = props;
  if (surface.sweep.correspondence === "parameter")
    throw new Error("sweep point location requires direction correspondence");
  function plane(u: number): number {
    const f: IAutoMovieSweepFrame = surface.frame(u);
    return (
      (point.x - f.origin.x) * f.normal.x +
      (point.y - f.origin.y) * f.normal.y +
      (point.z - f.origin.z) * f.normal.z
    );
  }
  const candidates: number[] = [];
  let previous: number = plane(0);
  for (let k: number = 1; k <= LOCATE_SWEEP_POINT_SAMPLES; ++k) {
    const u: number = k / LOCATE_SWEEP_POINT_SAMPLES;
    const value: number = plane(u);
    if (previous === 0) candidates.push((k - 1) / LOCATE_SWEEP_POINT_SAMPLES);
    else if (previous * value < 0) {
      const side: number = Math.sign(previous);
      candidates.push(
        bracketedBisection(
          (at: number): boolean => Math.sign(plane(at)) === side,
          (k - 1) / LOCATE_SWEEP_POINT_SAMPLES,
          u,
          powBinary64(2, 0.5 - LOCATE_SWEEP_POINT_BISECTIONS) / LOCATE_SWEEP_POINT_SAMPLES,
          "middle",
        ),
      );
    }
    previous = value;
  }
  if (previous === 0) candidates.push(1);
  if (candidates.length === 0)
    candidates.push(Math.abs(plane(0)) <= Math.abs(plane(1)) ? 0 : 1);
  let best: ILocateSweepPointBest | null = null;
  for (const u of candidates) {
    const f: IAutoMovieSweepFrame = surface.frame(u);
    const d: IAutoMovieVector3 = {
      x: point.x - f.origin.x,
      y: point.y - f.origin.y,
      z: point.z - f.origin.z,
    };
    const x: number = d.x * f.x.x + d.y * f.x.y + d.z * f.x.z;
    const y: number = d.x * f.y.x + d.y * f.y.y + d.z * f.y.z;
    const turn: number = Math.atan2(y, x) / (2 * Math.PI);
    const v: number = turn - Math.floor(turn);
    const offset: number = Math.hypot(x, y) - surface.radius(u, v);
    if (best === null || Math.abs(offset) < Math.abs(best.offset))
      best = { u, v, offset };
  }
  return best!;
}
