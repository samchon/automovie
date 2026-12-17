import type { IAutoMovieVector2 } from "@automovie/interface";

/**
 * The point of a Bezier curve at a parameter, by de Casteljau's halving.
 *
 * GarmentCode d449629979 (MIT), `pygarment/garmentcode/edge.py`, `CurveEdge`: a
 * curve is a Bezier of one or two control points between the edge's ends.
 */
export function bendGarmentCurve(
  controls: readonly IAutoMovieVector2[],
  t: number,
): IAutoMovieVector2 {
  let row: readonly IAutoMovieVector2[] = controls;
  while (row.length > 1)
    row = row.slice(1).map((q, k) => ({
      x: row[k]!.x + t * (q.x - row[k]!.x),
      y: row[k]!.y + t * (q.y - row[k]!.y),
    }));
  return row[0]!;
}
