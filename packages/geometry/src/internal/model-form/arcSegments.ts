import type {
  IAutoMovieModelEllipticArc,
  IAutoMovieVector2,
} from "@automovie/interface";

import { roundSegments } from "./roundSegments";

/**
 * Straight edges of an elliptic arc. An ellipse is a circle of its larger radius
 * pressed flat, which moves no edge farther off the curve.
 */
export function arcSegments(
  { from, to, segments, touch }: IAutoMovieModelEllipticArc,
  radii: IAutoMovieVector2,
): number {
  const span: number = Math.abs(to - from);
  if (!Number.isFinite(from) || !Number.isFinite(to) || !(span > 0) || span > 360)
    throw new RangeError("An arc must span more than 0 and at most 360 degrees");
  return segments ??
    roundSegments(Math.max(radii.x, radii.y), span, { from: Math.min(from, to), touch });
}
