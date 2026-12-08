import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPathCubic as ICatmullRomSegmentPathCubic } from "./catmull-rom-segment/IPathCubic";
import { prepareOutside } from "./prepareOutside";

/**
 * The squared distance from a point to the box about a cubic's Bezier control
 * points, which hold the cubic: never more than the distance to the cubic.
 */
export function prepareHullDistanceSquared(
  cubic: ICatmullRomSegmentPathCubic,
): (point: IAutoMovieVector3) => number {
  const x: (value: number) => number = prepareOutside(cubic.x);
  const y: (value: number) => number = prepareOutside(cubic.y);
  const z: (value: number) => number = prepareOutside(cubic.z);
  return (point: IAutoMovieVector3): number =>
    x(point.x) ** 2 + y(point.y) ** 2 + z(point.z) ** 2;
}
