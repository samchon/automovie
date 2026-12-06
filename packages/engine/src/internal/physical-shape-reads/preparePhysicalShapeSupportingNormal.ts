import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  readPhysicalShapeHull,
} from "../convex-hull/physical-hull/readPhysicalShapeHull";
import {
  preparePhysicalShapeNormal,
} from "../physical-shape/normal/preparePhysicalShapeNormal";
import {
  preparePlaceShapeSupport,
} from "../physical-shape/support/preparePlaceShapeSupport";
import {
  prepareReadShapeSupport,
} from "../physical-shape/support/prepareReadShapeSupport";
import { AXES } from "./AXES";
import type { ISupportingFace } from "./ISupportingFace";
import { ROUNDING } from "./ROUNDING";
import { add } from "../vectors/vector3";
import { cross } from "../vectors/vector3";
import { dot } from "../vectors/vector3";
import { inverse } from "../rotation/quaternion";
import { length as lengthVector3 } from "../vectors/vector3";
import { multiply } from "../rotation/quaternion";
import { normalize } from "../vectors/vector3";
import { rotateVector } from "../rotation/quaternion";
import { scale } from "../vectors/vector3";
import { subtract } from "../vectors/vector3";

export function preparePhysicalShapeSupportingNormal(
  shape: IAutoMoviePhysicalShape,
): (
  pose: IAutoMovieRigidTransform,
  point: IAutoMovieVector3,
  preferred: IAutoMovieVector3,
) => IAutoMovieVector3 {
  const hull: IAutoMoviePhysicalHullFaces.IHull | undefined =
    shape.kind === "hull"
      ? readPhysicalShapeHull(shape)
      : undefined;
  const normalAt: undefined | ReturnType<
    typeof preparePhysicalShapeNormal
  > = shape.kind === "sphere" || shape.kind === "capsule"
    ? preparePhysicalShapeNormal(shape)
    : undefined;
  const placeAt: ReturnType<typeof preparePlaceShapeSupport> =
    preparePlaceShapeSupport(shape);
  const supportAt: ReturnType<typeof prepareReadShapeSupport> =
    prepareReadShapeSupport(shape);
  // A box's faces, with the half extent along each axis, which has one
  // nonzero coordinate.
  const faces: readonly ISupportingFace[] | undefined =
    shape.kind === "box"
      ? AXES.map((axis: IAutoMovieVector3): ISupportingFace => ({
          axis,
          extent:
            axis.x !== 0
              ? shape.halfExtents.x
              : axis.y !== 0
                ? shape.halfExtents.y
                : shape.halfExtents.z,
        }))
      : undefined;
  return (
    pose: IAutoMovieRigidTransform,
    point: IAutoMovieVector3,
    preferred: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
  /*
   * The outward normal of the shape's supporting plane at a point of its surface
   * that lies nearest a preferred direction.
   *
   * A plane through a point of a convex solid's surface leaves the solid behind
   * it only when its outward normal lies in the solid's normal cone at that point
   * (Rockafellar 1970, Convex Analysis, section 23, the subdifferential of a
   * support function). The cone is one face's normal inside a face, the arc
   * between two faces' normals on a ridge, and the spherical polygon of the faces
   * about a corner. On a sphere's or a capsule's rounded surface it is the one
   * radial normal. Any other plane through the point cuts the solid. So the
   * preferred direction is kept where it lies in the cone, and otherwise the
   * cone's element of greatest dot product with it is taken. That element is a
   * generator or the nearest point of an arc between two generators. Where no
   * plane through the point supports the shape (a point off its surface), the
   * preferred direction is returned as given.
   * @param pose The shape's parent pose, world metres.
   * @param shape The shape.
   * @param point The point of its surface, world metres.
   * @param preferred The preferred outward direction, world, unit.
   * @returns The supporting plane's outward unit normal, world frame.
   */
  // A plane through the point with this outward normal leaves the shape
  // behind it.
    const supportOf: ReturnType<ReturnType<typeof prepareReadShapeSupport>> =
    supportAt(placeAt(pose));
    function supports(normal: IAutoMovieVector3): boolean {
      return (
      dot(
        subtract(supportOf(normal), point),
        normal,
      ) <= ROUNDING
    );
    }
    if (supports(preferred)) return preferred;

  // The cone's generators: the world normals of the faces the point lies on,
  // or a rounded surface's radial normal.
    const generators: IAutoMovieVector3[] = [];
    const rotation: IAutoMovieQuaternion = multiply(
      pose.rotation,
      shape.transform.rotation,
    );
    const local: IAutoMovieVector3 = rotateVector(
      inverse(rotation),
      subtract(
        point,
        add(
          pose.position,
          rotateVector(
            pose.rotation,
            shape.transform.position,
          ),
        ),
      ),
    );
    if (hull !== undefined) {
      for (const face of hull.faces)
      if (
        Math.abs(dot(face.normal, local) - face.offset) <=
        hull.tolerance
      )
        generators.push(
          rotateVector(rotation, face.normal),
        );
    } else if (faces !== undefined) {
      for (const { axis, extent } of faces)
      if (dot(axis, local) >= extent - ROUNDING)
        generators.push(rotateVector(rotation, axis));
    } else
    generators.push(
      normalAt!(pose)(point, preferred),
    );

  // The cone's nearest element to the preferred direction is a generator or
  // the nearest point on the arc between two of them.
    const candidates: IAutoMovieVector3[] = [...generators];
    generators.forEach((a: IAutoMovieVector3, i: number): void => {
    for (const b of generators.slice(i + 1)) {
      const across: IAutoMovieVector3 = cross(a, b);
      const length: number = lengthVector3(across);
      if (length <= ROUNDING) continue;
      const axis: IAutoMovieVector3 = scale(
        across,
        1 / length,
      );
      // The preferred direction's projection on the plane of the two, kept
      // where it lies on the arc between them.
      const flat: IAutoMovieVector3 = subtract(
        preferred,
        scale(
          axis,
          dot(preferred, axis),
        ),
      );
      if (lengthVector3(flat) <= ROUNDING) continue;
      const between: IAutoMovieVector3 = normalize(flat);
      if (
        dot(
          cross(a, between),
          axis,
        ) >= 0 &&
        dot(
          cross(between, b),
          axis,
        ) >= 0
      )
        candidates.push(between);
    }
  });
    let best: IAutoMovieVector3 | undefined;
    for (const normal of candidates)
    if (
      supports(normal) &&
      (best === undefined ||
        dot(normal, preferred) >
          dot(best, preferred))
    )
      best = normal;
    return best ?? preferred;
  };
}
