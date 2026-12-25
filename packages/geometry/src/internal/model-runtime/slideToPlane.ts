import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { axis } from "../rigid-transforms/transform";
import { dot, subtract } from "../vectors/vector3";

/** Metres a point slides along a unit direction until it lies on the plane square to a frame's +Y. */
export function slideToPlane(
  point: IAutoMovieVector3, direction: IAutoMovieVector3, plane: IAutoMovieTransform,
): number {
  const normal = axis(plane, "y");
  const way = subtract(plane.translation, point);
  const offset = dot(normal, way);
  // Each coordinate can lose one rounding in its transform and in the projection.
  const scale = Math.max(...[point, plane.translation].flatMap(({ x, y, z }) =>
    [Math.abs(x), Math.abs(y), Math.abs(z)]));
  if (Math.abs(offset) <= 8 * Number.EPSILON * scale) return 0;
  const rate = dot(normal, direction);
  const distance = rate ? offset / rate : Infinity;
  // A direction along the plane, or nearly along it, overflows the quotient.
  if (Math.abs(distance) === Infinity || distance < 0)
    throw new RangeError("The point slides away from the plane or along it");
  return distance;
}
