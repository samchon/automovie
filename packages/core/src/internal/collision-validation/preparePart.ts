import type {
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieSceneCollision,
  IAutoMovieSubjectBox,
} from "@automovie/interface";

import { powBinary64 } from "../binary64/binary64Operations";
import { preparePhysicalShapeBounds } from "../physical-bounds/preparePhysicalShapeBounds";
import type { IPreparedPart } from "./IPreparedPart";

/**
 * Apply the native query's coordinate-scale allowance before culling.
 */
export function preparePart(
  part: IAutoMovieSceneCollision.IPart,
): IPreparedPart | null {
  const source: IAutoMovieSceneCollision.IPart["geometry"] = part.geometry;
  if (
    source === null ||
    (source.kind === "shape" &&
      source.basis !== "displayed" &&
      source.basis !== "enclosing" &&
      source.basis !== "proxy")
  )
    return null;
  let bounds: IAutoMovieSubjectBox;
  let shape: IPreparedPart["shape"] = null;
  try {
    if (source.kind === "envelope") bounds = source.bounds;
    else {
      const collider: IAutoMoviePreparePhysicalGeometry.ICollider =
        source.collider;
      bounds = preparePhysicalShapeBounds(collider.shape)(collider.pose);
      shape = { collider, bounds };
    }
  } catch (_error) {
    return null;
  }
  if (
    bounds.min.x > bounds.max.x ||
    bounds.min.y > bounds.max.y ||
    bounds.min.z > bounds.max.z
  )
    return null;
  // The same coordinate-scale margin used by preparePhysicalGeometry before
  // its single-precision native query. Ambiguity around a limit stays visible.
  const margin: number =
    32 *
    powBinary64(2, -23) *
    Math.max(
      1,
      Math.abs(bounds.min.x),
      Math.abs(bounds.min.y),
      Math.abs(bounds.min.z),
      Math.abs(bounds.max.x),
      Math.abs(bounds.max.y),
      Math.abs(bounds.max.z),
    );
  const padded: IAutoMovieSubjectBox = {
    min: {
      x: bounds.min.x - margin,
      y: bounds.min.y - margin,
      z: bounds.min.z - margin,
    },
    max: {
      x: bounds.max.x + margin,
      y: bounds.max.y + margin,
      z: bounds.max.z + margin,
    },
  };
  return { source: part, bounds: padded, shape, margin };
}
