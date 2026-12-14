import type { IAutoMovieDrawingTriangle } from "@automovie/interface";

import { transformPoint as transformPointMatrix4 } from "../matrix/matrix4/transformPoint";

export function transformDrawingTriangles(
  matrix: readonly number[],
  triangles: readonly IAutoMovieDrawingTriangle[],
): IAutoMovieDrawingTriangle[] {
  return triangles.map(
    (triangle: IAutoMovieDrawingTriangle): IAutoMovieDrawingTriangle => ({
      a: transformPointMatrix4(matrix, triangle.a),
      b: transformPointMatrix4(matrix, triangle.b),
      c: transformPointMatrix4(matrix, triangle.c),
    }),
  );
}
