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
  return segments ??
    roundSegments(Math.max(radii.x, radii.y), Math.abs(to - from), { from: Math.min(from, to), touch });
}
