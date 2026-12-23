import type { IAutoMovieVector3 } from "@automovie/interface";

import { cross } from "../vectors/vector3/cross";
import { length } from "../vectors/vector3/length";
import { normalize } from "../vectors/vector3/normalize";
import { subtract } from "../vectors/vector3/subtract";
import { FACE_EPSILON } from "./FACE_EPSILON";

/*
 * The unit normal of a face, taken at its first corner whose two edges span a
 * cross product longer than `FACE_EPSILON`, taken relative to the edges where
 * their lengths multiply to less than one, so a small face is judged by its
 * shape and not by its size.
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
    const outgoing: IAutoMovieVector3 = subtract(
      corners[(index + 1) % corners.length]!,
      current,
    );
    const incoming: IAutoMovieVector3 = subtract(
      corners[(index + corners.length - 1) % corners.length]!,
      current,
    );
    const spans: IAutoMovieVector3 = cross(outgoing, incoming);
    const area: number = length(spans);
    // Own edge cross-product length can overflow binary64 on large faces.
    if (area === Infinity)
      throw new Error(`polyhedron face[${face}] needs a representable normal`);
    if (
      area >
      FACE_EPSILON * Math.min(1, length(outgoing) * length(incoming))
    ) {
      const unit: IAutoMovieVector3 = normalize(spans);
      return {
        x: unit.x === 0 ? 0 : unit.x,
        y: unit.y === 0 ? 0 : unit.y,
        z: unit.z === 0 ? 0 : unit.z,
      };
    }
  }
  throw new Error(`polyhedron face[${face}] encloses no area`);
}
