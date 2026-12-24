import type {
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometryPhysicalShapeRay } from "../../../physics/collision/AutoMovieGeometryPhysicalShapeRay";
import { ORIGIN_RIGID_TRANSFORM } from "../../entity-preparation/ORIGIN_RIGID_TRANSFORM";
import { preparePhysicalShapeBounds } from "../../physical-bounds/preparePhysicalShapeBounds";
import { addScaled } from "../../vectors/vector3/addScaled";
import { normalize } from "../../vectors/vector3/normalize";
import { scale } from "../../vectors/vector3/scale";
import { enclosesVolume } from "./enclosesVolume";
import { preparePhysicalShapeCast } from "./preparePhysicalShapeCast";

const AXES = ["x", "y", "z"] as const;

/**
 * Read the outer surface of the shapes one body carries, in any direction from any
 * point of that body.
 *
 * The ray runs from outside inward, so of several shapes one behind the other the
 * outermost answers, and a point inside a shape or between shapes reads as well.
 */
export function preparePhysicalShapeSurface(
  shapes: readonly IAutoMoviePhysicalShape[],
): AutoMovieGeometryPhysicalShapeRay.ISurface {
  const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const max: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  const casts: { readonly shape: string; readonly cast: AutoMovieGeometryPhysicalShapeRay.Cast }[] = [];
  const without: AutoMovieGeometryPhysicalShapeRay.IWithoutSurface[] = [];
  for (const shape of shapes)
    try {
      if (!enclosesVolume(shape)) throw new RangeError("it encloses no volume");
      const bounds = preparePhysicalShapeBounds(shape)(ORIGIN_RIGID_TRANSFORM);
      casts.push({
        shape: shape.id,
        cast: preparePhysicalShapeCast(shape)(ORIGIN_RIGID_TRANSFORM),
      });
      for (const axis of AXES) {
        min[axis] = Math.min(min[axis], bounds.min[axis]);
        max[axis] = Math.max(max[axis], bounds.max[axis]);
      }
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      without.push({ shape: shape.id, reason: error.message });
    }
  if (casts.length === 0 && without.length > 0)
    throw new RangeError(`No shape has a surface: ${without.map(({ shape, reason }) => `${shape}, ${reason}`).join("; ")}`);
  return {
    without,
    read: (from, direction) => {
      if (casts.length === 0) return undefined;
      const outward: IAutoMovieVector3 = normalize(direction);
      // The corner of the common bounds farthest from the point: no shape lies beyond it.
      const [x, y, z] = AXES.map((axis) => Math.max(Math.abs(from[axis] - min[axis]), Math.abs(max[axis] - from[axis])));
      const radius: number = Math.sqrt(x! * x! + y! * y! + z! * z!);
      const start: IAutoMovieVector3 = addScaled(from, outward, radius);
      const inward: IAutoMovieVector3 = scale(outward, -1);
      let first: AutoMovieGeometryPhysicalShapeRay.ISurfacePoint | undefined;
      let travelled: number = radius;
      for (const { shape, cast } of casts) {
        const hit = cast(start, inward, travelled);
        if (
          hit === undefined || (first !== undefined && hit.distance >= travelled)
        )
          continue;
        travelled = hit.distance;
        first = { shape, distance: radius - hit.distance, point: hit.point, normal: hit.normal };
      }
      return first;
    },
  };
}
