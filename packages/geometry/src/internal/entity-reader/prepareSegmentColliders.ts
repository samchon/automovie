import { AutoMovieGeometryPhysics } from "../../physics/dynamics/AutoMovieGeometryPhysics";
import type { AutoMovieGeometryPhysicalShapeRay } from "../../physics/collision/AutoMovieGeometryPhysicalShapeRay";
import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ORIGIN_RIGID_TRANSFORM } from "../entity-preparation/ORIGIN_RIGID_TRANSFORM";
import { preparePhysicalShapeCast } from "../physical-shape/ray/preparePhysicalShapeCast";

import type { ISegmentColliders } from "./ISegmentColliders";

const preparePhysicalShapeBounds = AutoMovieGeometryPhysics.preparePhysicalShapeBounds;

export function prepareSegmentColliders(
  shapes: readonly IAutoMoviePhysicalShape[],
): ISegmentColliders | undefined {
  const casts: AutoMovieGeometryPhysicalShapeRay.Cast[] = [];
  const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const max: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const source of shapes) {
    if (
      source.kind !== "box" &&
      source.kind !== "capsule" &&
      source.kind !== "hull" &&
      source.kind !== "sphere"
    )
      continue;
    // Ray casts retain geometry. Copy the admitted body collider so its
    // local pose and the extent used for tracing come from the same snapshot.
    const shape: IAutoMoviePhysicalShape = structuredClone(source);
    try {
      const bounds: IAutoMoviePhysicalShapeBounds.IResult =
        preparePhysicalShapeBounds(shape)(ORIGIN_RIGID_TRANSFORM);
      const axes = ["x", "y", "z"] as const;
      if (axes.some((axis): boolean => bounds.min[axis] >= bounds.max[axis]))
        continue;
      casts.push(preparePhysicalShapeCast(shape)(ORIGIN_RIGID_TRANSFORM));
      for (const axis of axes) {
        min[axis] = Math.min(min[axis], bounds.min[axis]);
        max[axis] = Math.max(max[axis], bounds.max[axis]);
      }
    } catch (error) {
      // An unusable collider cannot supply a face. The link's axis remains
      // readable, as do any other usable colliders on the same link.
      if (!(error instanceof RangeError)) throw error;
    }
  }
  if (casts.length === 0) return undefined;
  return {
    min,
    max,
    cast: (from, direction, reach) => {
      let first: AutoMovieGeometryPhysicalShapeRay.IContact | undefined;
      for (const cast of casts) {
        const hit = cast(from, direction, first?.distance ?? reach);
        if (hit !== undefined && !(first && hit.distance >= first.distance))
          first = hit;
      }
      return first;
    },
  };
}
