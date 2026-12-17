import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { GarmentCoordinateReader } from "./GarmentCoordinateReader";

/**
 * Sample a run from its start to the next run's, both included.
 *
 * Every point is a fixed sum of the run's stated points, so the derivative of
 * the sampled run by an unknown is the same sum of their derivatives.
 *
 * GarmentCode d449629979, `pygarment/garmentcode/edge.py`, `CurveEdge`: a curve
 * is a Bezier of one or two control points between the edge's ends.
 *
 * @param end Start of the next run.
 * @param read Reads each coordinate, or its derivative.
 */
export function sampleGarmentRun(
  run: IAutoMovieGarmentDeclaration.IRun,
  end: IAutoMovieGarmentDeclaration.IPoint,
  read: GarmentCoordinateReader,
): IAutoMovieVector2[] {
  const point = (p: IAutoMovieGarmentDeclaration.IPoint): IAutoMovieVector2 => ({
    x: read(p.x),
    y: read(p.y),
  });
  const a: IAutoMovieVector2 = point(run.from);
  const c: IAutoMovieVector2 = point(end);
  if (run.through) return [a, ...run.through.map(point), c];
  const steps: number = run.segments ?? 1;
  const b: IAutoMovieVector2 | undefined = run.bend && point(run.bend);
  const points: IAutoMovieVector2[] = [a];
  for (let i: number = 1; i < steps; ++i) {
    const t: number = i / steps;
    const mix = (u: number, v: number | undefined, w: number): number =>
      v === undefined
        ? u + t * (w - u)
        : (1 - t) * (1 - t) * u + 2 * t * (1 - t) * v + t * t * w;
    points.push({ x: mix(a.x, b?.x, c.x), y: mix(a.y, b?.y, c.y) });
  }
  points.push(c);
  return points;
}
