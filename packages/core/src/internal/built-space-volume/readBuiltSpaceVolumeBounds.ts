import type {
  IAutoMovieBuiltSpace,
  IAutoMovieConvexSpaceCell,
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import { boundWorldPoints } from "../world-point-bounds/boundWorldPoints";
import { enumerateConvexCellVertices } from "./enumerateConvexCellVertices";

/**
 * Bound a space's declared volume in world metres.
 *
 * Use all listed shell vertices or the finite corners of its cells. An
 * unbounded cell can understate its extent. Return `null` when there are no
 * corners.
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
