import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { ISurfacePoints } from "../motion-measuring/ISurfacePoints";
import { touchSurface } from "../motion-measuring/touchSurface";
import type { IComparison } from "./IComparison";
import type { IMovedFrame } from "./IMovedFrame";
import { compareFrames } from "./compareFrames";
import { offsetMoved } from "./offsetMoved";

const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/**
 * The least height of a surface over the plane that another frame has square to its `+Y`,
 * with its change.
 *
 * The lowest point also wanders over the surface when the surface turns. It wanders along
 * the plane, so that has no part in the first order.
 */
export function heightOver(plane: IMovedFrame, frame: IMovedFrame, surface: ISurfacePoints): IComparison {
  // The normal of the plane in the axes of the surface.
  const normal: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    AutoMovieGeometryQuaternion.inverse(frame.at.rotation),
    AutoMovieGeometryQuaternion.rotateVector(plane.at.rotation, { x: 0, y: 1, z: 0 }),
  );
  const { value, change, drifts } = compareFrames(plane, offsetMoved(frame, touchSurface(surface, normal), STILL), null);
  return { value: Float64Array.of(value[1]! - surface.radius), change: [change[1]!], drifts };
}
