import type { IAutoMovieVector3 } from "@automovie/interface";

import { roundDrawingScalar } from "../drawing-rounding/roundDrawingScalar";
import type { IWelded } from "./IWelded";

/*
 * A world point with its grid coordinates and welding key.
 */
export function weldPoint(point: IAutoMovieVector3): IWelded {
  const x: number = roundDrawingScalar(point.x);
  const y: number = roundDrawingScalar(point.y);
  const z: number = roundDrawingScalar(point.z);
  return { point, key: `${x},${y},${z}`, x, y, z };
}
