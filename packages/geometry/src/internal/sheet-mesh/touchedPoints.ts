import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareConvexHull2D } from "../convex-hull/hullQueries/prepareConvexHull2D";
import type { ILaidSheetPiece } from "./ILaidSheetPiece";
import { clipToSheetSlab } from "./clipToSheetSlab";
import { flatOf } from "./flatOf";
import { metPoints } from "./metPoints";

/**
 * List the corners of the triangles of one piece that a convex shape touches.
 *
 * @param bent Whether the sheet has other pieces. Then only the part of the shape within the
 *   thickness of this piece counts, and otherwise the whole shape is laid on its plane.
 * @param rounding Metres by which the rounding of the coordinates can part shapes that touch.
 */
export function touchedPoints(
  points: readonly IAutoMovieVector3[],
  { form, triangles }: ILaidSheetPiece,
  shape: readonly IAutoMovieVector3[],
  bent: boolean,
  rounding: number,
): ReadonlySet<number> {
  const near: readonly IAutoMovieVector3[] = bent
    ? clipToSheetSlab(form, shape, form.thickness)
    : shape;
  if (near.length === 0) return new Set();
  const flat = (point: IAutoMovieVector3): IAutoMovieVector3 =>
    flatOf(form, point);
  return metPoints(
    points.map(flat),
    triangles,
    prepareConvexHull2D()(near.map(flat)),
    rounding,
  );
}
