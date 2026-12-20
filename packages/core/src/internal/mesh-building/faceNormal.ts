import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { FACE_EPSILON } from "./FACE_EPSILON";

const cross = AutoMovieGeometryVector3.cross;
const length = AutoMovieGeometryVector3.length;
const normalize = AutoMovieGeometryVector3.normalize;
const subtract = AutoMovieGeometryVector3.subtract;

/*
 * The unit normal of a face, taken at its first corner whose two edges span a
 * cross product longer than `FACE_EPSILON`.
 *
 * Every corner of a convex face yields the same direction, so skipping a
 * straight corner, whose edges are parallel, changes nothing for a face that
 * has none and keeps a straight first corner from supplying a zero normal. A
 * face whose every corner is straight encloses no area and is refused.
 */
export function faceNormal(
  corners: readonly IAutoMovieVector3[],
  face: number,
): IAutoMovieVector3 {
  for (let index: number = 0; index < corners.length; ++index) {
    const current: IAutoMovieVector3 = corners[index]!;
    const spans: IAutoMovieVector3 = cross(
      subtract(
        corners[(index + 1) % corners.length]!,
        current,
      ),
      subtract(
        corners[(index + corners.length - 1) % corners.length]!,
        current,
      ),
    );
    if (length(spans) > FACE_EPSILON) return normalize(spans);
  }
  throw new Error(`polyhedron face[${face}] encloses no area`);
}
