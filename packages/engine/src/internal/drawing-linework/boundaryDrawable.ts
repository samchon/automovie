import type { IAutoMovieBuiltBoundary } from "@automovie/interface";

import type { IDrawable } from "./IDrawable";
import { boundaryShellTriangles } from "../drawing-triangles/boundaryShellTriangles";

/*
 * A face-only boundary's closed slab, carrying its first space.
 */
export function boundaryDrawable(boundary: IAutoMovieBuiltBoundary): IDrawable {
  return {
    id: boundary.id,
    kind: boundary.kind,
    space: boundary.spaces[0]!,
    triangles: boundaryShellTriangles(
      boundary.face!,
    ),
  };
}
