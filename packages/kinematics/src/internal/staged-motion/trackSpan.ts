import type { ICurveTrack } from "./ICurveTrack";
import { locatePiece } from "./locatePiece";

/** Search once per clock and side. A point query takes the right piece. */
export function trackSpan(
  { knots, span }: ICurveTrack,
  from: number,
  to: number,
): ICurveTrack["span"] {
  if (from !== span.from) {
    span.first = locatePiece(knots, knots.length - 1, from, "right");
    span.from = from;
  }
  if (to !== span.to) {
    span.last = locatePiece(knots, knots.length - 1, to, "left");
    span.to = to;
  }
  return span;
}
