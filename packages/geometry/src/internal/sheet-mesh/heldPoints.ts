import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILaidSheetSurface } from "./ILaidSheetSurface";
import { prepareHeldPoints } from "./prepareHeldPoints";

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
  sheet: ILaidSheetSurface,
  shape: readonly IAutoMovieVector3[],
): readonly number[] {
  return prepareHeldPoints(sheet, false).held(shape);
}
