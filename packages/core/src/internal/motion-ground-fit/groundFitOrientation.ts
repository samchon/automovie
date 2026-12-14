import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareOnPlane as spatialFramePrepareOnPlane } from "../motion-frame/spatial-frame/prepareOnPlane";

/**
 * Place `+Y` along a known surface normal while `+Z` keeps its plan heading.
 * A single contact can use this when the terrain provides its normal.
 */
export function groundFitOrientation(
  heading: number,
  normal: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const scale: number = Math.max(
    Math.abs(normal.x),
    Math.abs(normal.y),
    Math.abs(normal.z),
  );
  if (normal.y <= 0)
    throw new RangeError("A surface frame needs an upward normal");
  const x: number = normal.x / scale;
  const y: number = normal.y / scale;
  const z: number = normal.z / scale;
  const length: number = Math.hypot(x, y, z);
  // The in-plane forward rise, bounded by this slope, overflows on a nearly
  // vertical surface.
  if ((Math.abs(x) + Math.abs(z)) / y === Infinity)
    throw new RangeError("The normal is too steep to set the surface frame");
  const rotation: IAutoMovieQuaternion = spatialFramePrepareOnPlane(
    (heading / 180) * Math.PI,
  )({ x: x / length, y: y / length, z: z / length });
  return rotation;
}
