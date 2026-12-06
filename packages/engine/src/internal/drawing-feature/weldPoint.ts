import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IWelded } from "./IWelded";
import { roundDrawingScalar } from "../drawing-rounding/roundDrawingScalar";

/*
 * A world point with its grid coordinates and welding key.
 */
export function weldPoint(point: IAutoMovieVector3): IWelded {
  const x: number = roundDrawingScalar(point.x);
  const y: number = roundDrawingScalar(point.y);
  const z: number = roundDrawingScalar(point.z);
  return { point, key: `${x},${y},${z}`, x, y, z };
}
