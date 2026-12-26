import type { IAutoMovieVector3 } from "@automovie/interface";

import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import * as V from "../vectors/vector3";
import type { IPathSpan } from "./IPathSpan";

/**
 * The parameters whose chords stand for a span when its length is measured.
 *
 * The steps of the parameter are equal, and the span states how many it needs. A chord
 * over a step `h` leaves the curve by at most `h² / 8` times the greatest second
 * derivative, and that of a cubic is greatest at one of its ends.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): summing the chords of equal steps along the edge of a pattern
 * @param deviation Farthest a chord may stand from its curve, metres. Omitted, the
 *   position refinement of a film.
 * @returns The parameters with both ends, or null when an array cannot hold them.
 */
export function arcParameters(
  span: IPathSpan,
  deviation: number = DRAWN_DEVIATION,
): readonly number[] | null {
  const start: IAutoMovieVector3 = V.scale(span.quadratic, 2);
  const end: IAutoMovieVector3 = V.add(start, V.scale(span.cubic, 6));
  const bend: number = Math.max(V.length(start), V.length(end));
  const steps: number = Math.max(
    1,
    Math.ceil(Math.sqrt(bend / (8 * deviation))),
  );
  // An array has at most 2^32 - 1 entries.
  if (!(steps < 0xffff_ffff)) return null;
  return Array.from({ length: steps + 1 }, (_, i) => i / steps);
}
