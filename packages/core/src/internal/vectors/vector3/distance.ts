import type { IAutoMovieVector3 } from "@automovie/interface";

import { powBinary64 } from "../../binary64/binary64Operations";
import { extremeScale } from "./extremeScale";

/**
 * Measure the Euclidean distance between two points.
 *
 * Extreme differences take a scaled norm. A difference or distance beyond the
 * binary64 range yields `Infinity`.
 */
export function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  const x: number = a.x - b.x;
  const y: number = a.y - b.y;
  const z: number = a.z - b.z;
  const squared: number = x * x + y * y + z * z;
  if (squared >= powBinary64(2, -1000) && squared <= powBinary64(2, 1000)) return Math.sqrt(squared);
  const largest: number = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
  return extremeScale(largest) === 0 ? Math.sqrt(squared) : Math.hypot(x, y, z);
}
