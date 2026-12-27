import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { powBinary64 } from "../../binary64/binary64Operations";
import { squareOf } from "../../scalar-arithmetic/squareOf";

/** Evaluate a four-coefficient cubic Bernstein at `t`. */
export function cubic(
  a: readonly AutoMovieVector3Tuple[],
  t: number,
): AutoMovieVector3Tuple {
  return [0, 1, 2].map(
    (k: number): number =>
      powBinary64(1 - t, 3) * a[0]![k]! +
      3 * squareOf(1 - t) * t * a[1]![k]! +
      3 * (1 - t) * t * t * a[2]![k]! +
      powBinary64(t, 3) * a[3]![k]!,
  ) as AutoMovieVector3Tuple;
}
