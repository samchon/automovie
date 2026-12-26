import { type AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import { hypotBinary64 } from "../../binary64/binary64Operations";
import { add } from "../engineCurveMath64/add";
import { scale } from "../engineCurveMath64/scale";
import { sub } from "../engineCurveMath64/sub";

/**
 * Accumulate contour face area vectors and normalize each vertex once.
 *
 * Opposing areas can cancel; a zero vector stays zero.
 */
export function computeContourNormals64(
  vertices: readonly Readonly<AutoMovieVector3Tuple>[],
  triangles: readonly (readonly [number, number, number])[],
): number[] {
  const geometricNormals: AutoMovieVector3Tuple[] = vertices.map(
    (): AutoMovieVector3Tuple => [0, 0, 0],
  );
  for (const t of triangles) {
    const n: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
      sub(vertices[t[1]], vertices[t[0]]),
      sub(vertices[t[2]], vertices[t[0]]),
    );
    for (const i of t) geometricNormals[i] = add(geometricNormals[i], n);
  }
  return geometricNormals.flatMap(
    (normal: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
      const length: number = hypotBinary64(normal[0], normal[1], normal[2]);
      return length > 0 ? scale(normal, 1 / length) : [0, 0, 0];
    },
  );
}
