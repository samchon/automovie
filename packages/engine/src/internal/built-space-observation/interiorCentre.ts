import type {
  IAutoMovieBuiltSpace,
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  builtSpaceContainsPoint,
} from "../built-space-volume/builtSpaceContainsPoint";
import {
  enumerateConvexCellVertices,
} from "../built-space-volume/enumerateConvexCellVertices";
import { add } from "../vectors/vector3/add";
import { scale } from "../vectors/vector3/scale";

/**
 * An interior point of the space, or null when none is found.
 */
export function interiorCentre(
  space: IAutoMovieBuiltSpace,
  bounds: IAutoMovieSubjectBox,
): IAutoMovieVector3 | null {
  const middle: IAutoMovieVector3 = {
    x: (bounds.min.x + bounds.max.x) / 2,
    y: (bounds.min.y + bounds.max.y) / 2,
    z: (bounds.min.z + bounds.max.z) / 2,
  };
  if (builtSpaceContainsPoint(space, middle)) return middle;
  // Cell means are candidate interiors; numerical enumeration/averaging does
  // not replace checking the candidate through the space's own predicate.
  for (const cell of space.cells) {
    const vertices: IAutoMovieVector3[] = enumerateConvexCellVertices(
      cell,
    );
    if (vertices.length === 0) continue;
    const centre: IAutoMovieVector3 = scale(
      vertices.reduce(
        (
          sum: IAutoMovieVector3,
          vertex: IAutoMovieVector3,
        ): IAutoMovieVector3 => add(sum, vertex),
        { x: 0, y: 0, z: 0 },
      ),
      1 / vertices.length,
    );
    if (builtSpaceContainsPoint(space, centre)) return centre;
  }
  return null;
}
