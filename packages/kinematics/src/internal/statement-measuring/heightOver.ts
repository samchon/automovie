import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { ISurfacePoints } from "../motion-measuring/ISurfacePoints";
import type { IComparison } from "./IComparison";
import type { IMovedFrame } from "./IMovedFrame";
import { compareFrames } from "./compareFrames";
import { offsetMoved } from "./offsetMoved";

const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** Share of the size of a surface within which several points count as equally low. */
const LEVEL: number = 1e-12;

/**
 * The least height of a surface over the plane that another frame has square to its `+Y`,
 * with its change.
 *
 * The lowest point also wanders over the surface when the surface turns. It wanders along
 * the plane, so that has no part in the first order. Where several points are equally low
 * their mean stands for all of them.
 */
export function heightOver(plane: IMovedFrame, frame: IMovedFrame, { points, radius }: ISurfacePoints): IComparison {
  const { add, dot, length, scale } = AutoMovieGeometryVector3;
  // The normal of the plane in the axes of the surface.
  const normal: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    AutoMovieGeometryQuaternion.inverse(frame.at.rotation),
    AutoMovieGeometryQuaternion.rotateVector(plane.at.rotation, { x: 0, y: 1, z: 0 }),
  );
  const heights: readonly number[] = points.map((point: IAutoMovieVector3): number => dot(normal, point));
  const least: number = Math.min(...heights);
  const size: number = Math.max(...points.map(length));
  const lowest: readonly IAutoMovieVector3[] = points.filter((_, index: number): boolean => heights[index]! - least <= LEVEL * size);
  const mean: IAutoMovieVector3 = scale(lowest.reduce(add), 1 / lowest.length);
  const { value, change, drifts } = compareFrames(plane, offsetMoved(frame, mean, STILL), null);
  return { value: Float64Array.of(value[1]! - radius), change: [change[1]!], drifts };
}
