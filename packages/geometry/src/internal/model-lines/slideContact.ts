import type { IAutoMovieVector3 } from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { addScaled, cross, dot, length, normalize, subtract } from "../vectors/vector3";
import type { ILineStop } from "./ILineStop";

/**
 * Move a place on a round body sideways until the shortest ways from it to two others leave in
 * opposite directions.
 *
 * On a cylinder the place slides along the axis to the height that a straight line between both
 * has there once the surface is unrolled. On a sphere it slides into the plane of both and the
 * centre. It stays where neither way has a direction.
 */
export function slideContact(
  body: ILineStop.IRound,
  point: IAutoMovieVector3,
  before: IAutoMovieVector3,
  after: IAutoMovieVector3,
): IAutoMovieVector3 {
  const { at, axis, radius } = body;
  if (axis) {
    const flat = (delta: IAutoMovieVector3): IAutoMovieVector3 =>
      addScaled(delta, axis, -dot(delta, axis));
    const normal: IAutoMovieVector3 = normalize(flat(subtract(point, at)));
    const run = (delta: IAutoMovieVector3): number => {
      const across: IAutoMovieVector3 = flat(delta);
      return length(addScaled(across, normal, -dot(across, normal)));
    };
    const back: IAutoMovieVector3 = subtract(before, point);
    const ahead: IAutoMovieVector3 = subtract(after, point);
    const [first, last]: [number, number] = [run(back), run(ahead)];
    if (first + last <= 0) return point;
    const [low, high]: [number, number] = [dot(back, axis), dot(ahead, axis)];
    return addScaled(point, axis, low + (high - low) * (first / (first + last)));
  }
  const normal: IAutoMovieVector3 = normalize(subtract(point, at));
  const [p, q]: [IAutoMovieVector3, IAutoMovieVector3] = [subtract(before, at), subtract(after, at)];
  const across: IAutoMovieVector3 = cross(p, q);
  // Places on one line with the centre share no plane with it that rounding leaves standing.
  if (length(across) <= weldDistance(length(p) * length(q))) return point;
  const plane: IAutoMovieVector3 = normalize(across);
  const inside: IAutoMovieVector3 = normalize(addScaled(normal, plane, -dot(normal, plane)));
  return length(inside) > 0 ? addScaled(at, inside, radius) : point;
}
