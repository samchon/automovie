import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILaidSheetPiece } from "./ILaidSheetPiece";
import { prepareTouchedPoints } from "./prepareTouchedPoints";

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
  return prepareTouchedPoints(points, { form, triangles }, bent, false)(shape, rounding);
}
