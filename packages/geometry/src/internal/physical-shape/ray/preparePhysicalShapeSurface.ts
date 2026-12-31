import type {
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometryPhysicalShapeRay } from "../../../physics/collision/AutoMovieGeometryPhysicalShapeRay";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { compareSeparationGaps } from "../../shape-separation/compareSeparationGaps";
import { addScaled } from "../../vectors/vector3/addScaled";
import { scale } from "../../vectors/vector3/scale";
import type { IPhysicalShapeRaySpan } from "./IPhysicalShapeRaySpan";
import { preparePhysicalShapeSpan } from "./preparePhysicalShapeSpan";
import { prepareRayFrame } from "./prepareRayFrame";
import { rayCrossing } from "./rayCrossing";
import { rayEntryError } from "./rayEntryError";
import { rayPointCancels } from "./rayPointCancels";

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
      spans.push(prepareSurfaceSpan(shape));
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
      const inward: IAutoMovieVector3 = scale(direction, -1);
      let winner: (typeof spans)[number] | undefined;
      let best: IPhysicalShapeRaySpan | undefined;
      let bestFrom: IAutoMovieVector3 | undefined;
      let bestAlong: IAutoMovieVector3 | undefined;
      for (const item of spans) {
        const { from: origin, along, line } = item.frame(from, inward);
        let hit: IPhysicalShapeRaySpan | undefined = item.span(origin, along, 0, false, line);
        if (!hit || hit.enter > 0) continue;
        if (winner && best) {
          // An outward hit is farther when its inward entry is earlier.
          // Keep the winner's local line so a tie never rereads the caller.
          if ((hit.entry && best.entry) ||
              Math.abs(hit.enter - best.enter) <= rayEntryError(hit) + rayEntryError(best)) {
            if (!hit.entry) hit = item.span(origin, along, 0, true);
            if (!hit) continue;
            if (!best.entry) best = winner.span(bestFrom!, bestAlong!, 0, true);
            if (best && compareSeparationGaps(hit.entry!, best.entry!) >= 0) continue;
          } else if (hit.enter >= best.enter) continue;
        }
        winner = item;
        best = hit;
        bestFrom = origin;
        bestAlong = along;
      }
      if (!winner || !best) return undefined;
      if (!best.entry && rayPointCancels(from, inward, best.enter)) {
        best = winner.span(bestFrom!, bestAlong!, 0, true);
        if (!best) return undefined;
      }
      const crossing = best.entry
        ? rayCrossing(from, inward, best.entry, Infinity, true)
        : { distance: Math.max(0, -best.enter), point: addScaled(from, inward, best.enter) };
      if (!crossing) return undefined;
      const { shape, rotation } = winner;
      const span: IPhysicalShapeRaySpan = best;
      let normal: IAutoMovieVector3 | undefined;
      // A reader of the distance alone places no point and turns no normal.
      return {
        shape,
        distance: crossing.distance,
        get point(): IAutoMovieVector3 {
          return crossing.point;
        },
        get normal(): IAutoMovieVector3 {
          return (normal ??= rotateVector(rotation, span.normal));
        },
      };
    },
  };
}

/** Bind one solid's line reader in the body frame. */
function prepareSurfaceSpan(shape: IAutoMoviePhysicalShape) {
  // Admission and preparation share the same dimensions and plane data.
  const span = preparePhysicalShapeSpan(shape, true);
  const { position: p, rotation: q } = shape.transform;
  const position = { x: p.x, y: p.y, z: p.z };
  const rotation = { x: q.x, y: q.y, z: q.z, w: q.w };
  return {
    shape: shape.id,
    rotation,
    frame: prepareRayFrame({ position, rotation }),
    span,
  };
}
