import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { overflowsBinary64 } from "../binary64/overflowsBinary64";

/**
 * Divide a transformed vector by the scale of its sums.
 *
 * Throws `refusal` when a coordinate leaves binary64.
 */
export function restoreCurveTransform(
  x: number,
  y: number,
  z: number,
  scale: number,
  refusal: string,
): AutoMovieVector3Tuple {
  const out: AutoMovieVector3Tuple = [x / scale, y / scale, z / scale];
  // Detects overflow of the motion's own arithmetic, not an invalid input.
  if (out.some(overflowsBinary64)) throw new Error(refusal);
  return out;
}
