import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { GarmentCoordinateReader } from "./GarmentCoordinateReader";
import { listGarmentBends } from "./listGarmentBends";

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
  const controls: IAutoMovieVector2[] = [
    a,
    ...listGarmentBends(run).map(point),
    c,
  ];
  const points: IAutoMovieVector2[] = [a];
  for (let i: number = 1; i < steps; ++i) {
    const t: number = i / steps;
    // De Casteljau: halve the controls toward `t` until one point is left.
    let row: IAutoMovieVector2[] = controls;
    while (row.length > 1)
      row = row.slice(1).map((q, k) => ({
        x: row[k]!.x + t * (q.x - row[k]!.x),
        y: row[k]!.y + t * (q.y - row[k]!.y),
      }));
    points.push(row[0]!);
  }
  points.push(c);
  return points;
}
