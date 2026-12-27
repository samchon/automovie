import type {
  IAutoMovieGeometryError,
  IAutoMovieRigSolid,
} from "@automovie/interface";

import { readLineFaces } from "./readLineFaces";

/**
 * Tell what is wrong with the faces of a solid before any line is met with it.
 *
 * These are the errors of {@link prepareSurfaceLine}, without the search tree that only a line needs.
 *
 * @returns An empty list when lines can meet the whole solid.
 */
export function checkSurfaceLine(
  solid: Exclude<IAutoMovieRigSolid, { readonly kind: "terrain" }>,
): readonly IAutoMovieGeometryError[] {
  const errors: IAutoMovieGeometryError[] = [];
  readLineFaces(solid, (finding) => void errors.push(finding));
  return errors;
}
