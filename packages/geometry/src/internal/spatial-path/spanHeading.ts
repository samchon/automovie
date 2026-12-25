import type { IAutoMovieVector3 } from "@automovie/interface";

import * as V from "../vectors/vector3";
import type { IPathSpan } from "./IPathSpan";
import { spanDerivative } from "./spanDerivative";

/**
 * Unit direction in which a span is passed at a parameter.
 *
 * A smooth path that turns back on itself stands still there, so its slope says
 * nothing. The span then leaves the place along its bend, and came to it against
 * its bend.
 */
export function spanHeading(span: IPathSpan, t: number): IAutoMovieVector3 {
  const least: number = STILL * (V.length(span.linear) +
    2 * V.length(span.quadratic) + 3 * V.length(span.cubic));
  const slope: IAutoMovieVector3 = spanDerivative(span, t);
  if (V.length(slope) > least) return V.normalize(slope);
  const bend: IAutoMovieVector3 = V.add(
    V.scale(span.quadratic, 2),
    V.scale(span.cubic, 6 * t),
  );
  return V.normalize(
    V.length(bend) > least
      ? V.scale(bend, t > 0.5 ? -1 : 1)
      : V.subtract(span.b, span.a),
  );
}

/**
 * Share of its coefficients below which a slope is their rounding. They round by
 * about 1e-16 of their size, so a slope above it has its direction within 1e-6.
 */
const STILL: number = 1e-9;
