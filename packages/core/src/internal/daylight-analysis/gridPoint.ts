import {
  IAutoMovieVector3,
  type IAutoMovieAnalysisWorkplane,
} from "@automovie/interface";

import type { IGridPointPlane } from "./IGridPointPlane";

/*
 * Place cell (i,j) at half-cell offsets on the request's normalized U/V axes,
 * in model metres from its origin. Admitted positive dimensions/counts and
 * in-range loop indices are premises; oblique axes form a parallelogram and
 * finite inputs do not guarantee finite sums.
 *
 * Constant arithmetic returns a new vector without changing or retaining the
 * borrowed workplane/frame.
 */
export function gridPoint(
  workplane: IAutoMovieAnalysisWorkplane,
  plane: IGridPointPlane,
  i: number,
  j: number,
): IAutoMovieVector3 {
  const u: number = ((i + 0.5) * workplane.sizeU) / workplane.countU;
  const v: number = ((j + 0.5) * workplane.sizeV) / workplane.countV;
  return {
    x: workplane.origin.x + plane.axisU.x * u + plane.axisV.x * v,
    y: workplane.origin.y + plane.axisU.y * u + plane.axisV.y * v,
    z: workplane.origin.z + plane.axisU.z * u + plane.axisV.z * v,
  };
}
