import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometryPhysicalShapeRay } from "../../../physics/collision/AutoMovieGeometryPhysicalShapeRay";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { preparePhysicalShapeSpan } from "./preparePhysicalShapeSpan";
import { prepareRayFrame } from "./prepareRayFrame";
import { rayPointCancels } from "./rayPointCancels";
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
  const local = snapshot(shape.transform);
  return (pose) => {
    const body = snapshot(pose);
    const frame = prepareRayFrame(local, body);
    return (from, direction, reach) => {
      const along: IAutoMovieVector3 = { x: direction.x, y: direction.y, z: direction.z };
      const origin: IAutoMovieVector3 = { x: from.x, y: from.y, z: from.z };
      const line = frame(origin, along);
      // The exact path retains the original direction. Compare reach in
      // metres only after clipping the interval in that parameter.
      const limit: number = line.grid ? Infinity : reach;
      let hit = span(line.from, line.along, limit, false, line.grid);
      if (hit && !hit.entry && hit.enter > 0 && rayPointCancels(origin, along, hit.enter))
        hit = span(line.from, line.along, limit, true, line.grid);
      const contact: AutoMovieGeometryPhysicalShapeRay.IContact | undefined =
        readRaySpan(hit, origin, along, reach);
      return (
        contact && {
          ...contact,
          normal: rotateVector(body.rotation, rotateVector(local.rotation, contact.normal)),
        }
      );
    };
  };
}

/** Read inherited accessors as well as plain record fields. */
function snapshot({ position: p, rotation: q }: IAutoMovieRigidTransform): IAutoMovieRigidTransform {
  return {
    position: { x: p.x, y: p.y, z: p.z },
    rotation: { x: q.x, y: q.y, z: q.z, w: q.w },
  };
}
