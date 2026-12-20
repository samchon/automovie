import {
  AutoMovieGeometryViewOutline,
  AutoMovieGeometryViewParallelAxis,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionParallelAxis,
  IAutoMovieViewAxis,
  IAutoMovieViewParallelAxis,
} from "@automovie/interface";

import { humanResultReason } from "../../result/humanResultReason";

/**
 * Prepare authored world-mm origin curves and fixed unit chart directions.
 */
export function humanHeadSourceAxisOf(
  origin: IAutoMovieViewParallelAxis.IOrigin,
  u: AutoMovieVector3Tuple,
  v: AutoMovieVector3Tuple,
): IAutoMovieViewAxis.IAxis {
  const declaration: IAutoMovieConstructionParallelAxis = {
    type: "parallel",
    origin: {
      x: AutoMovieGeometryViewOutline.scale(origin.x, 0.001, 0.001),
      y: AutoMovieGeometryViewOutline.scale(origin.y, 0.001, 0.001),
      z: AutoMovieGeometryViewOutline.scale(origin.z, 0.001, 0.001),
    },
    u: { x: u[0], y: u[1], z: u[2] },
    v: { x: v[0], y: v[1], z: v[2] },
  };
  const axisResult = AutoMovieGeometryViewParallelAxis.from(declaration);
  if (!axisResult.success)
    throw new Error(`Head source axis: ${humanResultReason(axisResult)}`);
  return axisResult.value;
}
