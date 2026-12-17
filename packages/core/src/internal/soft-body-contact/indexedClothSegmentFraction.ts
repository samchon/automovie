import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import { dot as dotVector3 } from "../vectors/vector3/dot";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";

/** The clamped share along segment ab of p's projection. */
export function indexedClothSegmentFraction(
  a: Vector,
  b: Vector,
  p: Vector,
): number {
  const axis: Vector = subtractVector3(b, a);
  const norm: number = dotVector3(axis, axis);
  return norm > 0
    ? Math.max(0, Math.min(1, dotVector3(axis, subtractVector3(p, a)) / norm))
    : 0;
}
