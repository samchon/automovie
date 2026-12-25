import type {
  IAutoMovieBuildTextGeometry,
  IAutoMovieConstraintError,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieTessellation,
} from "@automovie/interface";

import { triangulateRegion } from "../planar-region/triangulateRegion";
import { shapeText } from "./shapeText";

/** Lay a text out and triangulate its ink flat on the face. */
export function buildTextGeometry(
  props: IAutoMovieBuildTextGeometry.IProps,
): IAutoMovieResult<
  IAutoMovieTessellation,
  IAutoMovieConstraintError | IAutoMovieGeometryError,
  IAutoMovieTessellation | null
> {
  const { placed, errors } = shapeText(props, ({ outer, holes }) =>
    triangulateRegion(outer, holes ?? [], "polygon"),
  );
  const value: IAutoMovieTessellation = {
    positions: [],
    normals: [],
    indices: [],
  };
  for (const { x, y, forms } of placed)
    for (const { points, triangles } of forms) {
      const base: number = value.positions.length / 3;
      for (const point of points) {
        value.positions.push(x + point.x, y + point.y, 0);
        value.normals.push(0, 0, 1);
      }
      for (const index of triangles) value.indices.push(base + index);
    }
  return errors.length === 0
    ? { success: true, value }
    : {
        success: false,
        value: value.indices.length === 0 ? null : value,
        errors,
      };
}
