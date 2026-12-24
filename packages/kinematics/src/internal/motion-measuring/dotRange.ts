import type { AutoMovieGeometryOutwardIntervalOperations } from "@automovie/geometry";

import { controlRange } from "./controlRange";
import { dotControls } from "./dotControls";
import { lengthRange } from "./lengthRange";

/**
 * The range of the dot product of two vectors that are known up to an error each.
 *
 * The errors change it by at most `errorA |b| + errorB |a| + errorA errorB`.
 */
export function dotRange(
  a: readonly (readonly number[])[],
  errorA: number,
  b: readonly (readonly number[])[],
  errorB: number,
): AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval {
  const [, longA] = lengthRange(a, 0);
  const [, longB] = lengthRange(b, 0);
  return controlRange(
    dotControls(a, b),
    errorA * longB + errorB * longA + errorA * errorB,
  );
}
