import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { plus } from "./plus";
import { sub } from "./sub";
import { scale } from "./scale";
import { dot } from "./dot";

export function segmentDistance(
  p: AutoMovieVector3Tuple,
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): number {
  const ab: AutoMovieVector3Tuple = sub(b, a);
  const f: number = Math.min(
    1,
    Math.max(0, dot(sub(p, a), ab) / dot(ab, ab)),
  );
  return Math.hypot(...sub(p, plus(a, scale(ab, f))));
}
