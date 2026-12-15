import type { IAutoMovieLoftSectionFrame } from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../../geometry/solid/AutoMovieCoreSolidVector";

/**
 * Project a world point to planar coordinates of a frame.
 *
 * A child chain uses it to phase vertices inherited from a parent ring near its
 * end plane.
 */
export function local(
  frame: IAutoMovieLoftSectionFrame,
  p: readonly [number, number, number],
): [number, number] {
  const d: [number, number, number] = [
    p[0] - frame.origin[0],
    p[1] - frame.origin[1],
    p[2] - frame.origin[2],
  ];
  return [
    AutoMovieCoreSolidVector.dot(d, frame.u),
    AutoMovieCoreSolidVector.dot(d, frame.v),
  ];
}
