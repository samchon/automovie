import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { clone } from "./clone";
import { mixCoordinate } from "./mixCoordinate";

/** Interpolate `a + (b - a) t` without clamping. */
export function mix(
  a: Readonly<AutoMovieVector3Tuple>,
  b: Readonly<AutoMovieVector3Tuple>,
  t: number,
): AutoMovieVector3Tuple {
  if (t === 0) return clone(a);
  if (t === 1) return clone(b);
  return [
    mixCoordinate(a[0], b[0], t),
    mixCoordinate(a[1], b[1], t),
    mixCoordinate(a[2], b[2], t),
  ];
}
