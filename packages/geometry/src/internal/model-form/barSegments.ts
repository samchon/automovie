import type { IAutoMovieModelShapeBar } from "@automovie/interface";

import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { roundSegments } from "./roundSegments";
import { atan2Binary64 } from "../binary64/binary64Operations";

/**
 * Boxes along a bent and tapered bar.
 *
 * Its axis is a parabola that falls `bend` over the span, so the middle of one of
 * `n` equal chords lies `bend / (4 n²)` off it. A box is as wide as the bar at its
 * middle, so its ends miss the taper by a `4 n`th of what the bar loses in width.
 */
export function barSegments(
  { width, depth, bend = 0, taper = 1 }: IAutoMovieModelShapeBar,
  span: number,
): number {
  return Math.max(
    Math.ceil(Math.sqrt(Math.abs(bend) / (4 * DRAWN_DEVIATION))),
    Math.ceil(Math.max(width, depth) * Math.abs(1 - taper) / (4 * DRAWN_DEVIATION)),
    // The angle limit alone: a radius of nothing never leaves its arc.
    roundSegments(0, atan2Binary64(2 * Math.abs(bend), span) * (180 / Math.PI)),
  );
}
