import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
import { extremeScale } from "./extremeScale";

/** Normalize an X, Y, Z tuple into a fresh tuple, scaling extreme inputs first. */
export function normalizeTuple(
  value: Readonly<AutoMovieVector3Tuple>,
): AutoMovieVector3Tuple {
  let [x, y, z] = value;
  const divisor: number = extremeScale(Math.max(Math.abs(x), Math.abs(y), Math.abs(z)));
  if (divisor !== 0) {
    x /= divisor;
    y /= divisor;
    z /= divisor;
  }
  const length: number = hypotBinary64(x, y, z);
  if (length === 0) return [0, 0, 0];
  const factor: number = 1 / length;
  return [x * factor, y * factor, z * factor];
}
