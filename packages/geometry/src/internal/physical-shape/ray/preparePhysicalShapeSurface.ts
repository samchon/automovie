import type {
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometryPhysicalShapeRay } from "../../../physics/collision/AutoMovieGeometryPhysicalShapeRay";
import { readPhysicalShapeHull } from "../../convex-hull/physical-hull/readPhysicalShapeHull";
import { ORIGIN_RIGID_TRANSFORM } from "../../entity-preparation/ORIGIN_RIGID_TRANSFORM";
import { inverse } from "../../rotation/quaternion/inverse";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { addScaled } from "../../vectors/vector3/addScaled";
import { normalize } from "../../vectors/vector3/normalize";
import { scale } from "../../vectors/vector3/scale";
import { subtract } from "../../vectors/vector3/subtract";
import { preparePhysicalShapeFrame } from "../frame/preparePhysicalShapeFrame";
import { enclosesVolume } from "./enclosesVolume";
import { preparePhysicalShapeSpan } from "./preparePhysicalShapeSpan";

/**
 * Read the outer surface of the shapes one body carries, in any direction from any
 * point of that body.
 *
 * The negative entry parameter on the inward line is the outer distance
 * on the outward ray. Measuring it from the query point avoids subtracting
 * two distances to a remote corner of the body's bounds.
 */
export function preparePhysicalShapeSurface(
  shapes: readonly IAutoMoviePhysicalShape[],
): AutoMovieGeometryPhysicalShapeRay.ISurface {
  const spans: ReturnType<typeof prepareSurfaceSpan>[] = [];
  const without: AutoMovieGeometryPhysicalShapeRay.IWithoutSurface[] = [];
  for (const shape of shapes)
    try {
      // The volume check and the line reader need the same hull, including
      // when the caller supplies only points or a live hull getter.
      let solid = shape;
      if (shape.kind === "hull") {
        const { id, material, transform, points, affineCapsule } = shape;
        solid = { kind: "hull", id, material, transform, points, hull: readPhysicalShapeHull(shape),
          ...(affineCapsule && { affineCapsule }) };
      }
      if (!enclosesVolume(solid)) throw new RangeError("it encloses no volume");
      spans.push(prepareSurfaceSpan(solid));
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      without.push({ shape: shape.id, reason: error.message });
    }
  if (spans.length === 0 && without.length > 0)
    throw new RangeError(`No shape has a surface: ${without.map(({ shape, reason }) => `${shape}, ${reason}`).join("; ")}`);
  return {
    without,
    read: (from, direction) => {
      if (spans.length === 0) return undefined;
      const outward: IAutoMovieVector3 = normalize(direction);
      const inward: IAutoMovieVector3 = scale(outward, -1);
      let first: AutoMovieGeometryPhysicalShapeRay.ISurfacePoint | undefined;
      for (const { shape, centre, rotation, back, span } of spans) {
        const hit = span(
          rotateVector(back, subtract(from, centre)),
          rotateVector(back, inward),
        );
        if (hit === undefined || hit.enter > 0) continue;
        const distance: number = Math.max(0, -hit.enter);
        if (first !== undefined && distance <= first.distance) continue;
        first = {
          shape,
          distance,
          point: addScaled(from, outward, distance),
          normal: rotateVector(rotation, hit.normal),
        };
      }
      return first;
    },
  };
}

/** Bind one solid's line reader in the body frame. */
function prepareSurfaceSpan(shape: IAutoMoviePhysicalShape) {
  const { centre, rotation } = preparePhysicalShapeFrame(shape)(
    ORIGIN_RIGID_TRANSFORM,
  );
  return {
    shape: shape.id,
    centre,
    rotation,
    back: inverse(rotation),
    span: preparePhysicalShapeSpan(shape),
  };
}
