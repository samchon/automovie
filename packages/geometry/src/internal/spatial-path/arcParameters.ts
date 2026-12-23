import * as V from "../vectors/vector3";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPathSpan } from "./IPathSpan";

/** Farthest a chord may stand from its curve, metres. A millimetre is below what a travelling body shows. */
const SAG: number = 1e-3;

/**
 * The parameters whose chords stand for a span when its length is measured.
 *
 * Humanoit ab8ca9cf, `src/clothing/pattern.js` `arcSamples`: equal steps of the
 * parameter, whose chords are summed. The source takes 64 steps for every edge. Here
 * the span states how many it needs. A chord over a step `h` leaves the curve
 * by at most `h² / 8` times the greatest second derivative, and that of a cubic
 * is greatest at one of its ends.
 *
 * @returns The parameters with both ends, or null when an array cannot hold them.
 */
export function arcParameters(span: IPathSpan): readonly number[] | null {
  const start: IAutoMovieVector3 = V.scale(span.quadratic, 2);
  const end: IAutoMovieVector3 = V.add(start, V.scale(span.cubic, 6));
  const bend: number = Math.max(V.length(start), V.length(end));
  const steps: number = Math.max(1, Math.ceil(Math.sqrt(bend / (8 * SAG))));
  // An array has at most 2^32 - 1 entries.
  if (!(steps < 0xffff_ffff)) return null;
  return Array.from({ length: steps + 1 }, (_, i) => i / steps);
}
