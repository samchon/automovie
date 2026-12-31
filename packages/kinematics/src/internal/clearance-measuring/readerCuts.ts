import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/** Collect changes of law, cubic boundaries and component reversals in every pass. */
export function readerCuts(
  pieces: readonly IAutoMovieResolvedPieces[],
  laws: readonly IAutoMovieMotionInterval[],
  window?: IAutoMovieMotionInterval,
  turnsCache: Map<IAutoMovieStagedCurve, (readonly number[] | undefined)[]> = new Map(),
): readonly number[] {
  const cuts: Set<number> = new Set();
  for (const { start, end } of laws) {
    if (window !== undefined && (end < window.start || start > window.end))
      continue;
    cuts.add(start);
    cuts.add(end);
  }
  const seenCurveIntervals: Map<IAutoMovieStagedCurve, IAutoMovieMotionInterval[]> = new Map();
  for (const { interval, place, attitude, coordinates, parted } of pieces) {
    if (window !== undefined && (interval.end < window.start || interval.start > window.end))
      continue;
    cuts.add(interval.start);
    cuts.add(interval.end);
    const clip: IAutoMovieMotionInterval = window === undefined
      ? interval
      : {
          start: Math.max(interval.start, window.start),
          end: Math.min(interval.end, window.end),
        };
    if (place !== null) add(place, clip);
    if (attitude !== null) add(attitude, clip);
    for (const curve of coordinates) if (curve !== null) add(curve, clip);
    for (const part of parted ?? []) {
      add(part.place, clip);
      add(part.attitude, clip);
    }
  }
  // Different pieces can carry the same curve. Its knots and reversals
  // belong to the union of those windows. Keep every piece edge above.
  for (const [curve, spans] of seenCurveIntervals) {
    if (spans.length > 1) spans.sort((a, b) => a.start - b.start);
    let { start, end } = spans[0]!;
    for (let i = 1; i < spans.length; ++i) {
      const next = spans[i]!;
      if (next.start > end) {
        scan(curve, start, end);
        start = next.start;
      }
      end = Math.max(end, next.end);
    }
    scan(curve, start, end);
  }
  return [...cuts];

  function add(curve: IAutoMovieStagedCurve, span: IAutoMovieMotionInterval): void {
    if (span.start >= span.end) return;
    const spans = seenCurveIntervals.get(curve);
    if (spans === undefined) seenCurveIntervals.set(curve, [span]);
    else spans.push(span);
  }

  function scan(curve: IAutoMovieStagedCurve, start: number, end: number): void {
    const { repeats, times, width } = curve;
    const passes: number = repeats?.count ?? 1;
    const period: number = times[times.length - 1]! - times[0]!;
    const first: number = period > 0
      ? Math.max(0, Math.floor((start - times[0]!) / period) - 1)
      : 0;
    const last: number = period > 0
      ? Math.min(passes - 1, Math.ceil((end - times[0]!) / period) + 1)
      : 0;
    let knotTurns: (readonly number[] | undefined)[] | undefined = turnsCache.get(curve);
    if (knotTurns === undefined) {
      knotTurns = Array.from({ length: Math.max(0, times.length - 1) }, (): undefined => undefined);
      turnsCache.set(curve, knotTurns);
    }
    for (let knot: number = 0; knot + 1 < times.length; ++knot) {
      const span: number = times[knot + 1]! - times[knot]!;
      let overlaps: boolean = false;
      for (let pass: number = first; pass <= last; ++pass) {
        const from: number = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(
          times,
          knot,
          pass,
        );
        if (from + span > start && from < end) {
          overlaps = true;
          break;
        }
        if (pass + 1 === pass) break;
      }
      if (!overlaps) continue;
      let offsets: readonly number[] | undefined = knotTurns[knot];
      if (offsets === undefined) {
        const { coefficients } = curve;
        const found: number[] = [0];
        for (let axis: number = 0; axis < width; ++axis)
          found.push(...AutoMovieGeometryCubicPieceOperations.cubicTurns(
            coefficients,
            4 * (width * knot + axis),
            0,
            span,
          ));
        offsets = found;
        knotTurns[knot] = offsets;
      }
      for (let pass: number = first; pass <= last; ++pass) {
        const from: number = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(
          times,
          knot,
          pass,
        );
        if (from + span <= start || from >= end) {
          if (pass + 1 === pass) break;
          continue;
        }
        for (let i: number = 0; i < offsets.length; ++i) {
          const second: number = from + offsets[i]!;
          if (start < second && second < end) cuts.add(second);
        }
        if (pass + 1 === pass) break;
      }
    }
    const until: number = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(
      times,
      times.length - 1,
      passes - 1,
    );
    if (start < until && until < end) cuts.add(until);
  }
}
