import type { IAutoMoviePhysicalShape, IAutoMovieVector3 } from "@automovie/interface";

import type { IPlacedPhysicalShapeSupport } from "./IPlacedPhysicalShapeSupport";
import { add as addVector3 } from "../../vectors/vector3/add";
import { dot as dotVector3 } from "../../vectors/vector3/dot";
import { length as lengthVector3 } from "../../vectors/vector3/length";
import { rotateVector as rotateVectorQuaternion } from "../../rotation/quaternion/rotateVector";
import { scale as scaleVector3 } from "../../vectors/vector3/scale";

/**
 * Prepare a placed collider's world support point along a world direction.
 *
 * The support `s(d) = argmax_{p in S} p . d` is how GJK and EPA query a convex
 * solid (Gilbert, Johnson and Keerthi 1988; van den Bergen 2003, ch. 4). A
 * sphere's is its centre plus the radius along the direction; a capsule's the
 * farther axis end plus the radius; a box's the corner matching the
 * direction's signs; a hull's the vertex of greatest dot product. The
 * direction's length is unused, and a zero direction keeps the same sign and
 * tie choices.
 */
export function prepareReadShapeSupport(
  shape: IAutoMoviePhysicalShape,
): (
  placed: IPlacedPhysicalShapeSupport,
) => (direction: IAutoMovieVector3) => IAutoMovieVector3 {
  const support: (local: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareLocal(shape);
  return (placed) => (direction) =>
    addVector3(
      placed.centre,
      rotateVectorQuaternion(
        placed.rotation,
        support(
          rotateVectorQuaternion(placed.inverse, direction),
        ),
      ),
    );
}

/** Prepare a shape's support point along a direction, both in its own frame. */
function prepareLocal(
  shape: IAutoMoviePhysicalShape,
): (local: IAutoMovieVector3) => IAutoMovieVector3 {
  if (shape.kind === "sphere") {
    const { radius } = shape;
    return (local) => scaleVector3(unit(local), radius);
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
      let best: number = dotVector3(point, local);
      for (let i: number = 1; i < points.length; ++i) {
        const candidate: IAutoMovieVector3 = points[i]!;
        const dot: number = dotVector3(candidate, local);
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

/** Normalize a vector; the zero vector stays zero. */
function unit(vector: IAutoMovieVector3): IAutoMovieVector3 {
  const length: number = lengthVector3(vector);
  return length > 0
    ? { x: vector.x / length, y: vector.y / length, z: vector.z / length }
    : { x: 0, y: 0, z: 0 };
}
