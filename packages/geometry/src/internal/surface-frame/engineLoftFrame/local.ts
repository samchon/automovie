
import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";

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
    AutoMovieGeometrySolidVector.dot(d, frame.u),
    AutoMovieGeometrySolidVector.dot(d, frame.v),
  ];
}
