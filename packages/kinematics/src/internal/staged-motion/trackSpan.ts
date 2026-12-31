import type { ICurveTrack } from "./ICurveTrack";
import { locatePiece } from "./locatePiece";

/** Search once per clock and side. A point query takes the right piece. */
export function trackSpan(
  track: ICurveTrack,
  from: number,
  to: number,
): ICurveTrack["span"] {
  const { knots, span } = track;
  if (from === span.from && to === span.to) return span;
  if (knots.length >= 5) span.search?.(track, from, to);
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
