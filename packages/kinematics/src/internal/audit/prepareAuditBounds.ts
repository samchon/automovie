import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import { MotionEnvelope } from "../performance/MotionEnvelope";

/** Share the enclosure across pairs only within one reader and one audit interval. */
export function prepareAuditBounds(
  reader: Reader,
  interval: Reader["interval"],
) {
  const envelope = MotionEnvelope.of(reader);
  const known = new Map<string, ReturnType<typeof prepare>>();
  function prepare(id: string) {
    const bound = envelope?.bound(id, interval);
    if (!bound) return null;
    const boundaries = new Map<number, Reader.IBoundary>();
    for (let i = 0; i < bound.boundaries.length; ++i) {
      const b = bound.boundaries[i]!;
      boundaries.set(b.filmSecond, b);
    }
    // Both rigid and articulated envelopes partition time before emitting
    // one piece per solid. A pair may subdivide any of those spans further.
    const spans = new Map<number, { end: number; shapes: string[]; pieces: Map<string, Reader.IPiece> }>();
    for (const piece of bound.pieces) {
      const { start, end } = piece.interval;
      if (piece.body !== id) return null;
      let span = spans.get(start);
      if (!span) {
        span = { end, shapes: [], pieces: new Map() };
        spans.set(start, span);
      }
      if (span.end !== end || span.pieces.has(piece.shape)) return null;
      span.shapes.push(piece.shape);
      span.pieces.set(piece.shape, piece);
    }
    const starts = [...spans.keys()].sort((a, b) => a - b);
    const keys = new Set(boundaries.keys());
    for (let i = 0; i < starts.length; ++i) {
      const start = starts[i]!;
      const { end } = spans.get(start)!;
      if (end > (starts[i + 1] ?? Infinity)) return null;
      keys.add(start);
      keys.add(end);
    }
    function cover(lo: number, hi: number) {
      let a = 0, b = starts.length;
      while (a < b) {
        const mid = (a + b) >>> 1;
        if (starts[mid]! <= lo) a = mid + 1;
        else b = mid;
      }
      const span = a ? spans.get(starts[a - 1]!) : undefined;
      return span && hi <= span.end ? span : null;
    }
    return { boundaries, keys, cover };
  }
  return (id: string) => {
    if (!known.has(id)) known.set(id, prepare(id));
    return known.get(id);
  };
}
