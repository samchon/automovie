import type {
  AutoMovieVector3Tuple,
  IAutoMovieCurveMath64,
} from "@automovie/interface";

import { add } from "./add";
import { clone } from "./clone";
import { scale } from "./scale";
import { sub } from "./sub";

/**
 * Build a periodic cubic path from supports and third-scaled angular slopes.
 *
 * Each span's handles use that span's width.
 */
export function spans(
  points: readonly AutoMovieVector3Tuple[],
  handles: readonly AutoMovieVector3Tuple[],
  widths: readonly number[],
): IAutoMovieCurveMath64.Span[] {
  return points.map(
    (p: AutoMovieVector3Tuple, i: number): IAutoMovieCurveMath64.Span => {
      const n: number = (i + 1) % points.length;
      return [
        clone(p),
        add(p, scale(handles[i]!, widths[i]!)),
        sub(points[n]!, scale(handles[n]!, widths[i]!)),
        clone(points[n]!),
      ];
    },
  );
}
