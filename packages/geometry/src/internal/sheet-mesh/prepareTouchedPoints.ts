import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareConvexHull2D } from "../convex-hull/hullQueries/prepareConvexHull2D";
import type { ILaidSheetPiece } from "./ILaidSheetPiece";
import { clipToSheetSlab } from "./clipToSheetSlab";
import { flatOf } from "./flatOf";
import { prepareMetPoints } from "./prepareMetPoints";

/** Reuse a piece projection only while the laid mesh is unchanged. */
export function prepareTouchedPoints(
  points: readonly IAutoMovieVector3[],
  { form, triangles }: ILaidSheetPiece,
  bent: boolean,
  repeated: boolean,
) {
  const flat = (point: IAutoMovieVector3): IAutoMovieVector3 => flatOf(form, point);
  const hull = prepareConvexHull2D();
  let projected: IAutoMovieVector3[] | undefined;
  let indexed: ReturnType<typeof prepareMetPoints> | undefined;
  return (shape: readonly IAutoMovieVector3[], rounding: number): ReadonlySet<number> => {
    const near = bent ? clipToSheetSlab(form, shape, form.thickness) : shape;
    if (near.length === 0) return new Set();
    if (!projected) {
      projected = [];
      for (const index of triangles) projected[index] ??= flat(points[index]!);
    }
    const outline = hull(near.map(flat));
    indexed ??= prepareMetPoints(projected, triangles, repeated);
    return indexed(outline, rounding);
  };
}
