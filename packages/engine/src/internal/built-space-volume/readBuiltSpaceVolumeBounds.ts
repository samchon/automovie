import type { IAutoMovieBuiltSpace, IAutoMovieConvexSpaceCell, IAutoMovieSubjectBox, IAutoMovieVector3 } from "@automovie/interface";

import { boundWorldPoints } from "../world-point-bounds/boundWorldPoints";
import { enumerateConvexCellVertices } from "./enumerateConvexCellVertices";

/**
 * The world box one logical space's own stated volume occupies.
 *
 * Both spellings answer here so no consumer has to know which one a space
 * used: a shelled space is bounded by its own vertices and a celled space by
 * the corners its half-spaces cut. A space that states no volume, and a space
 * whose cells close nothing, report null rather than a box of the origin.
 *
 * The box is world-space in metres. Every listed shell vertex counts, used by
 * a triangle or not, and an unbounded cell contributes only the corners it
 * has, so its extent can be understated.
 *
 * @param space Logical space whose stated volume is boxed.
 * @returns A new world box, or null when the space states no corner.
 */
export function readBuiltSpaceVolumeBounds(
  space: IAutoMovieBuiltSpace,
): IAutoMovieSubjectBox | null {
  return boundWorldPoints(
    space.shell !== undefined
      ? space.shell.vertices
      : space.cells.flatMap(
          (cell: IAutoMovieConvexSpaceCell): IAutoMovieVector3[] =>
            enumerateConvexCellVertices(cell),
        ),
  );
}
