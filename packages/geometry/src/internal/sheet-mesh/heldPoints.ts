import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { nestedCoordinateRounding } from "../scalar-arithmetic/nestedCoordinateRounding";
import type { ILaidSheetPiece } from "./ILaidSheetPiece";
import type { ILaidSheetSurface } from "./ILaidSheetSurface";
import { coordinateReach } from "./coordinateReach";
import { flatOf } from "./flatOf";
import { touchedPoints } from "./touchedPoints";

/**
 * List the sorted vertex indices of a laid sheet held by a flat convex shape: the corners of
 * every triangle the shape touches. A shape that lies beside a triangle by no more than the
 * rounding of the coordinates touches it, as a hem on the outline of the sheet does.
 *
 * A single-piece flat sheet projects the whole shape onto its plane. On a multi-piece surface,
 * each piece is tested only against the slab of the shape within that piece's thickness. When
 * the shape touches no triangle, the vertex nearest to each corner of the shape holds.
 *
 * The cells beside a line are held whole, so the sheet leaves the hold a cell away from the line.
 * `layHeldSheet` lays a sheet that leaves its straight holds at the line.
 *
 * @param sheet Laid sheet surface in its root frame.
 * @param shape Corners of the holding convex shape around once, in the sheet's frame.
 */
export function heldPoints(
  { points, pieces }: ILaidSheetSurface,
  shape: readonly IAutoMovieVector3[],
): readonly number[] {
  const bent: boolean = pieces.length > 1;
  const rounding: number = nestedCoordinateRounding(
    Math.max(coordinateReach(points), coordinateReach(shape)),
  );
  const held: Set<number> = new Set(
    pieces.flatMap((piece: ILaidSheetPiece): readonly number[] => [
      ...touchedPoints(points, piece, shape, bent, rounding),
    ]),
  );
  if (held.size === 0 && pieces.length > 0)
    for (const corner of shape) {
      const { form }: ILaidSheetPiece = pieces[0]!;
      const distances: readonly number[] = points.map(
        (point: IAutoMovieVector3): number =>
          bent
            ? AutoMovieGeometryVector3.distance(point, corner)
            : AutoMovieGeometryVector3.distance(
                flatOf(form, point),
                flatOf(form, corner),
              ),
      );
      held.add(
        distances.reduce(
          (best: number, one: number, index: number): number =>
            one < distances[best]! ? index : best,
          0,
        ),
      );
    }
  return [...held].sort((a: number, b: number): number => a - b);
}
