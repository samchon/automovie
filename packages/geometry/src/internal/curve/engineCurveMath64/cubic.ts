import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { powBinary64 } from "../../binary64/binary64Operations";
import { squareOf } from "../../scalar-arithmetic/squareOf";
import { clone } from "./clone";

/** Evaluate a four-coefficient cubic Bernstein at `t`. */
export function cubic(
  a: readonly AutoMovieVector3Tuple[],
  t: number,
): AutoMovieVector3Tuple {
  if (t === 0 || t === 1) return clone(a[3 * t]!);
  const b0: number = powBinary64(1 - t, 3);
  const b1: number = 3 * squareOf(1 - t) * t;
  const b2: number = 3 * (1 - t) * t * t;
  const b3: number = powBinary64(t, 3);
  function coordinate(k: number): number {
    return b0 * a[0]![k]! + b1 * a[1]![k]! + b2 * a[2]![k]! + b3 * a[3]![k]!;
  }
  return [coordinate(0), coordinate(1), coordinate(2)];
}
