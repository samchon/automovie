import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IShapeFrame } from "./IShapeFrame";

/**
 * The projection of the shape's furthest point against the given normal.
 */
export function projectShape(
  { shape, centre, inverse }: IShapeFrame,
  normal: IAutoMovieVector3,
): number {
  const along: number = AutoMovieEngineVector3.dot(centre, normal);
  if (shape.kind === "sphere") return along - shape.radius;
  const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    inverse,
    normal,
  );
  if (shape.kind === "capsule")
    return along - Math.abs(local.y) * shape.halfLength - shape.radius;
  if (shape.kind === "box")
    return (
      along -
      Math.abs(local.x) * shape.halfExtents.x -
      Math.abs(local.y) * shape.halfExtents.y -
      Math.abs(local.z) * shape.halfExtents.z
    );
  let least: number = Infinity;
  for (const point of shape.points)
    least = Math.min(least, along + AutoMovieEngineVector3.dot(point, local));
  return least;
}
