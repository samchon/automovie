import type {
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { preparePlaceShapeSupport } from "./preparePlaceShapeSupport";

/*
 * A convex collider's support point: its world point farthest along a
 * direction, `s(d) = argmax_{p in S} p . d`, the mapping GJK and EPA query a
 * convex solid through (Gilbert, Johnson and Keerthi 1988; van den Bergen 2003,
 * "Collision Detection in Interactive 3D Environments", ch. 4).
 *
 * A sphere's is its centre plus its radius along the direction; a capsule's the
 * axis end farther along it plus the radius; a box's the corner whose signs
 * match the direction's in the box frame; a hull's the vertex of greatest dot
 * product. Zero directions follow the same sign and tie choices.
 * Parameter shape: The shape.
 * Returns: The support point, world metres, of the placed collider along a
 * world direction, whose length is not used.
 */
export function prepareReadShapeSupport(
  shape: IAutoMoviePhysicalShape,
): (
  placed: preparePlaceShapeSupport.IPlacedShapeSupport,
) => (direction: IAutoMovieVector3) => IAutoMovieVector3 {
  const support: (local: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareLocal(shape);
  return (placed) => (direction) =>
    AutoMovieEngineVector3.add(
      placed.centre,
      AutoMovieEngineQuaternion.rotateVector(
        placed.rotation,
        support(
          AutoMovieEngineQuaternion.rotateVector(placed.inverse, direction),
        ),
      ),
    );
}

/*
 * A shape's support point along a direction, both in its own frame.
 */
function prepareLocal(
  shape: IAutoMoviePhysicalShape,
): (local: IAutoMovieVector3) => IAutoMovieVector3 {
  if (shape.kind === "sphere") {
    const { radius } = shape;
    return (local) => AutoMovieEngineVector3.scale(unit(local), radius);
  }
  if (shape.kind === "capsule") {
    const { radius, halfLength } = shape;
    return (local) => {
      const along: IAutoMovieVector3 = unit(local);
      return {
        x: along.x * radius,
        y: (along.y >= 0 ? halfLength : -halfLength) + along.y * radius,
        z: along.z * radius,
      };
    };
  }
  if (shape.kind === "box") {
    const { x, y, z } = shape.halfExtents;
    return (local) => ({
      x: local.x >= 0 ? x : -x,
      y: local.y >= 0 ? y : -y,
      z: local.z >= 0 ? z : -z,
    });
  }
  if (shape.kind === "hull") {
    const { points } = shape;
    return (local) => {
      let point: IAutoMovieVector3 = points[0]!;
      let best: number = AutoMovieEngineVector3.dot(point, local);
      for (let i: number = 1; i < points.length; ++i) {
        const candidate: IAutoMovieVector3 = points[i]!;
        const dot: number = AutoMovieEngineVector3.dot(candidate, local);
        if (dot > best) {
          best = dot;
          point = candidate;
        }
      }
      return point;
    };
  }
  shape satisfies never;
  throw new Error("Unknown physical shape kind");
}

/*
 * A vector's unit direction; the zero vector for the zero vector.
 */
function unit(vector: IAutoMovieVector3): IAutoMovieVector3 {
  const length: number = AutoMovieEngineVector3.length(vector);
  return length > 0
    ? { x: vector.x / length, y: vector.y / length, z: vector.z / length }
    : { x: 0, y: 0, z: 0 };
}
