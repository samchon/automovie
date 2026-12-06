import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeSurfaceAnchor,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  readPhysicalShapeHull,
} from "../convex-hull/physical-hull/readPhysicalShapeHull";
import { add } from "../vectors/vector3";
import { dot } from "../vectors/vector3";
import { inverse } from "../rotation/quaternion";
import { multiply } from "../rotation/quaternion";
import { normalize } from "../vectors/vector3";
import { rotateVector } from "../rotation/quaternion";
import { scale } from "../vectors/vector3";

export function preparePhysicalShapeSurfaceAnchor(
  shape: IAutoMoviePhysicalShape,
): (
  pose: IAutoMovieRigidTransform,
  normal: IAutoMovieVector3,
) => IAutoMoviePhysicalShapeSurfaceAnchor.IResult {
  const hull: IAutoMoviePhysicalHullFaces.IHull | undefined =
    shape.kind === "hull"
      ? readPhysicalShapeHull(shape)
      : undefined;
  function sign(value: number): number {
    return Math.abs(value) < 1e-12 ? 0 : Math.sign(value);
  }
  return (
    pose: IAutoMovieRigidTransform,
    normal: IAutoMovieVector3,
  ): IAutoMoviePhysicalShapeSurfaceAnchor.IResult => {
  /*
   * A collider's exact support surface in a specified bone-local outward
   * direction. Capsule ties select the segment midpoint rather than an arbitrary
   * cap; boxes select the face centre on tied coordinates; hulls select the mean
   * of the tied vertices.
   */
    const world: IAutoMovieVector3 = rotateVector(
      pose.rotation,
      normalize(normal),
    );
    const rotation: IAutoMovieRigidTransform["rotation"] =
    multiply(
      pose.rotation,
      shape.transform.rotation,
    );
    const direction: IAutoMovieVector3 = rotateVector(
      inverse(rotation),
      world,
    );
    let point: IAutoMovieVector3;
    if (shape.kind === "box")
    point = {
      x: sign(direction.x) * shape.halfExtents.x,
      y: sign(direction.y) * shape.halfExtents.y,
      z: sign(direction.z) * shape.halfExtents.z,
    };
    else if (shape.kind === "sphere" || shape.kind === "capsule")
    point = add(
      scale(direction, shape.radius),
      {
        x: 0,
        y: shape.kind === "capsule" ? sign(direction.y) * shape.halfLength : 0,
        z: 0,
      },
    );
  else if (hull !== undefined) {
    // The support feature: the mean of the vertices farthest along the
    // direction, a vertex, an edge midpoint or a face's vertex mean.
      let reach: number = -Infinity;
      for (const vertex of hull.vertices)
      reach = Math.max(reach, dot(vertex, direction));
      const support: IAutoMovieVector3[] = hull.vertices.filter(
      (vertex: IAutoMovieVector3): boolean =>
        dot(vertex, direction) >= reach - hull.tolerance,
    );
      point = { x: 0, y: 0, z: 0 };
      for (const vertex of support)
      point = add(
        point,
        scale(vertex, 1 / support.length),
      );
    } else throw new Error("Unknown physical shape kind");
    return {
      point: add(
        add(
          pose.position,
          rotateVector(
            pose.rotation,
            shape.transform.position,
          ),
        ),
        rotateVector(rotation, point),
      ),
      normal: world,
    };
  };
}
