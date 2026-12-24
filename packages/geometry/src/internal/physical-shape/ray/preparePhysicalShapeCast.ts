import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometryPhysicalShapeRay } from "../../../physics/collision/AutoMovieGeometryPhysicalShapeRay";
import { inverse } from "../../rotation/quaternion/inverse";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { normalize } from "../../vectors/vector3/normalize";
import { subtract } from "../../vectors/vector3/subtract";
import { preparePhysicalShapeFrame } from "../frame/preparePhysicalShapeFrame";
import { preparePhysicalShapeSpan } from "./preparePhysicalShapeSpan";
import { readRaySpan } from "./readRaySpan";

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
  const span: ReturnType<typeof preparePhysicalShapeSpan> = preparePhysicalShapeSpan(
    shape,
  );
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
