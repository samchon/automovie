import type {
  IAutoMovieGeometryError,
  IAutoMovieRigSolidGround,
  IAutoMovieRigSolidMesh,
} from "@automovie/interface";

import { listSurfaceTriangles } from "./listSurfaceTriangles";

/**
 * Tell what is wrong with the triangles of a solid before any gap is read.
 *
 * These are the errors of {@link prepareSurfaceGap}, without the search tree that only a reading needs.
 *
 * @returns An empty list when gaps can be read from the whole solid.
 */
export function checkSurfaceGap(
  solid: IAutoMovieRigSolidGround | IAutoMovieRigSolidMesh,
): readonly IAutoMovieGeometryError[] {
  const errors: IAutoMovieGeometryError[] = [];
  listSurfaceTriangles(solid, (finding) => void errors.push(finding));
  return errors;
}
