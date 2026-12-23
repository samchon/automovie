import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometryPhysicalShapeRay } from "../../../physics/collision/AutoMovieGeometryPhysicalShapeRay";
import { readPhysicalShapeHull } from "../../convex-hull/physical-hull/readPhysicalShapeHull";
import { inverse } from "../../rotation/quaternion/inverse";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { ZERO } from "../../vectors/vector3/ZERO";
import { normalize } from "../../vectors/vector3/normalize";
import { subtract } from "../../vectors/vector3/subtract";
import { preparePhysicalShapeFrame } from "../frame/preparePhysicalShapeFrame";
import type { IPhysicalShapeRaySpan } from "./IPhysicalShapeRaySpan";
import { readRaySpan } from "./readRaySpan";
import { spanCapsule } from "./spanCapsule";
import { spanPlanes } from "./spanPlanes";
import { spanSphere } from "./spanSphere";

/**
 * Prepare exact ray casts against one collider: a box or a hull by its planes,
 * a ball and a capsule by their quadratic. No step count or tolerance decides
 * the hit, so a grazing ray and a collider of a millimetre are read alike.
 *
 * The collider's geometry is read once, at preparation.
 */
export function preparePhysicalShapeCast(
  shape: IAutoMoviePhysicalShape,
): (pose: IAutoMovieRigidTransform) => AutoMovieGeometryPhysicalShapeRay.Cast {
  const span: (
    from: IAutoMovieVector3,
    along: IAutoMovieVector3,
  ) => IPhysicalShapeRaySpan | undefined = prepareSpan(shape);
  const place = preparePhysicalShapeFrame(shape);
  return (pose) => {
    const { centre, rotation } = place(pose);
    const back: IAutoMovieQuaternion = inverse(rotation);
    return (from, direction, reach) => {
      const along: IAutoMovieVector3 = normalize(direction);
      const contact: AutoMovieGeometryPhysicalShapeRay.IContact | undefined =
        readRaySpan(
          span(
            rotateVector(back, subtract(from, centre)),
            rotateVector(back, along),
          ),
          from,
          along,
          reach,
        );
      return (
        contact && {
          ...contact,
          normal: rotateVector(rotation, contact.normal),
        }
      );
    };
  };
}

function prepareSpan(
  shape: IAutoMoviePhysicalShape,
): (
  from: IAutoMovieVector3,
  along: IAutoMovieVector3,
) => IPhysicalShapeRaySpan | undefined {
  if (shape.kind === "sphere") {
    const radius: number = shape.radius;
    return (from, along) => spanSphere(from, along, ZERO, radius);
  }
  if (shape.kind === "capsule") {
    const { radius, halfLength } = shape;
    return (from, along) => spanCapsule(from, along, radius, halfLength);
  }
  if (shape.kind === "box") {
    const { x, y, z } = shape.halfExtents;
    const planes = [
      { normal: { x: 1, y: 0, z: 0 }, offset: x },
      { normal: { x: -1, y: 0, z: 0 }, offset: x },
      { normal: { x: 0, y: 1, z: 0 }, offset: y },
      { normal: { x: 0, y: -1, z: 0 }, offset: y },
      { normal: { x: 0, y: 0, z: 1 }, offset: z },
      { normal: { x: 0, y: 0, z: -1 }, offset: z },
    ];
    return (from, along) => spanPlanes(from, along, planes);
  }
  if (shape.kind === "hull") {
    const { faces } = readPhysicalShapeHull(shape);
    return (from, along) => spanPlanes(from, along, faces);
  }
  shape satisfies never;
  throw new Error("Unknown physical shape kind");
}
