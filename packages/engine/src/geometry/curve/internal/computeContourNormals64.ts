import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieEngineCurveMath64 } from "../../AutoMovieEngineCurveMath64";

/*
 * Accumulate emitted contour-face area vectors and normalize each vertex once.
 * Positions remain in the original common millimetre chart. Opposing areas can
 * cancel; a zero accumulated vector stays zero without a substitute normal.
 */
export function computeContourNormals64(
  vertices: readonly Readonly<AutoMovieVector3Tuple>[],
  triangles: readonly (readonly [number, number, number])[],
): number[] {
  const geometricNormals: AutoMovieVector3Tuple[] = vertices.map((): AutoMovieVector3Tuple => [0, 0, 0]);
  for (const t of triangles) {
    const n: AutoMovieVector3Tuple = cross(
      sub(vertices[t[1]], vertices[t[0]]),
      sub(vertices[t[2]], vertices[t[0]]),
    );
    for (const i of t) geometricNormals[i] = add(geometricNormals[i], n);
  }
  return geometricNormals.flatMap((normal: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
    const length: number = Math.hypot(...normal);
    return length > 0 ? mul(normal, 1 / length) : [0, 0, 0];
  });
}
const add: typeof AutoMovieEngineCurveMath64.add = AutoMovieEngineCurveMath64.add,
  sub: typeof AutoMovieEngineCurveMath64.sub = AutoMovieEngineCurveMath64.sub,
  mul: typeof AutoMovieEngineCurveMath64.scale = AutoMovieEngineCurveMath64.scale;

function cross(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}
