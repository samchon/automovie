import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHullSupport } from "../physical-shape/support/prepareHullSupport";
import { inverse, multiply, rotateVector } from "../rotation/quaternion";
import { add, dot } from "../vectors/vector3";

export function preparePhysicalShapeSpan(
  shape: IAutoMoviePhysicalShape,
): (
  pose: IAutoMovieRigidTransform,
  axis: IAutoMovieVector3,
) => readonly [number, number] {
  const support = shape.kind === "hull" && shape.points.length > 12
    ? prepareHullSupport(shape.points)
    : undefined;
  return (
    pose: IAutoMovieRigidTransform,
    axis: IAutoMovieVector3,
  ): readonly [number, number] => {
  /*
   * The interval an admitted shape covers along a world direction: the lowest and
   * highest projections of its points onto a unit axis, metres from the world
   * origin. The shape is placed by its parent pose composed with its own
   * transform.
   * @param pose The shape's parent pose, world metres.
   * @param shape The shape.
   * @param axis A unit direction, world frame.
   * @returns The low and high projections, metres along the axis.
   */
    const rotation: IAutoMovieQuaternion = multiply(
      pose.rotation,
      shape.transform.rotation,
    );
    const centre: number = dot(
      add(pose.position, rotateVector(pose.rotation, shape.transform.position)),
      axis,
    );
  // The axis in the shape's own frame, so local points project directly.
    const local: IAutoMovieVector3 = rotateVector(inverse(rotation), axis);
    if (shape.kind === "sphere")
    return [centre - shape.radius, centre + shape.radius];
    if (shape.kind === "capsule") {
      const half: number = shape.radius + shape.halfLength * Math.abs(local.y);
      return [centre - half, centre + half];
    }
    if (shape.kind === "box") {
      const half: number =
      shape.halfExtents.x * Math.abs(local.x) +
      shape.halfExtents.y * Math.abs(local.y) +
      shape.halfExtents.z * Math.abs(local.z);
      return [centre - half, centre + half];
    }
    if (shape.kind === "hull") {
      if (support) {
        const project = (i: number): number => dot(shape.points[i]!, local);
        const { x, y, z } = local;
        const low = support(-x, -y, -z, (i) => -project(i));
        const high = support(x, y, z, project);
        return [centre + project(low), centre + project(high)];
      }
      let lo: number = Infinity;
      let hi: number = -Infinity;
      for (const point of shape.points) {
        const along: number = dot(point, local);
        lo = Math.min(lo, along);
        hi = Math.max(hi, along);
      }
      return [centre + lo, centre + hi];
    }
    shape satisfies never;
    throw new Error("Unknown physical shape kind");
  };
}
