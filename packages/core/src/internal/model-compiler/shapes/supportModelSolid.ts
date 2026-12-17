import type {
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { scale } from "../../vectors/vector3/scale";
import type { IModelSolid } from "../IModelSolid";

/**
 * The point of a solid farthest along a direction, both in the solid's frame.
 *
 * Follows `local_support_point` of Parry `b3c3584ce9`,
 * `src/shape/{cuboid,ball,cylinder,cone,capsule,convex_polyhedron}.rs`
 * (Apache-2.0). Core's cone has its base at `+Y`.
 */
export function supportModelSolid(
  solid: IModelSolid,
  direction: IAutoMovieVector3,
): IAutoMovieVector3 {
  if (solid.cell !== null) {
    const points: readonly IAutoMovieVector3[] = solid.cell.points;
    let best: IAutoMovieVector3 = points[0]!;
    let reach: number = -Infinity;
    for (const point of points) {
      const along: number =
        point.x * direction.x + point.y * direction.y + point.z * direction.z;
      if (along > reach) {
        reach = along;
        best = point;
      }
    }
    return { ...best };
  }
  const shape: IAutoMoviePrimitiveShape = (
    solid.geometry as { shape: IAutoMoviePrimitiveShape }
  ).shape;
  switch (shape.type) {
    case "box":
      return {
        x: side(direction.x, shape.width / 2),
        y: side(direction.y, shape.height / 2),
        z: side(direction.z, shape.depth / 2),
      };
    case "sphere":
      return round(direction, shape.radius);
    case "capsule": {
      const point: IAutoMovieVector3 = round(direction, shape.radius);
      point.y += side(direction.y, shape.height / 2);
      return point;
    }
    case "cylinder": {
      const point: IAutoMovieVector3 = round(
        { x: direction.x, y: 0, z: direction.z },
        shape.radius,
      );
      point.y = side(direction.y, shape.height / 2);
      return point;
    }
    case "cone": {
      const base: IAutoMovieVector3 = round(
        { x: direction.x, y: 0, z: direction.z },
        shape.radius,
      );
      base.y = shape.height / 2;
      const along: number =
        base.x * direction.x + base.y * direction.y + base.z * direction.z;
      return along > -base.y * direction.y
        ? base
        : { x: 0, y: -shape.height / 2, z: 0 };
    }
    case "plane":
      return { x: 0, y: 0, z: 0 };
  }
}

function side(direction: number, half: number): number {
  return direction < 0 ? -half : half;
}

function round(direction: IAutoMovieVector3, radius: number): IAutoMovieVector3 {
  const length: number = Math.hypot(direction.x, direction.y, direction.z);
  return length === 0
    ? { x: 0, y: 0, z: 0 }
    : scale(direction, radius / length);
}
