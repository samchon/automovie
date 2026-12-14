import { AutoMovieCoreSolidVector } from "@automovie/core";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanSegmentFrameUnit } from "./humanSegmentFrameUnit";

/** `a` made square to the unit `n`, unit; `a` along `n` has no square part and is refused. */
export function humanSegmentFramePerpendicular(
  a: AutoMovieVector3Tuple,
  n: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return humanSegmentFrameUnit(
    AutoMovieCoreSolidVector.sub(
      a,
      AutoMovieCoreSolidVector.scale(n, AutoMovieCoreSolidVector.dot(a, n)),
    ),
  );
}
