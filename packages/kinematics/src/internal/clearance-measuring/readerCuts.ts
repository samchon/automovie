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
): readonly number[] {
  const cuts: Set<number> = new Set();
  for (const { start, end } of laws) {
    cuts.add(start);
    cuts.add(end);
  }
  for (const { interval, place, attitude, coordinates, parted } of pieces) {
    cuts.add(interval.start);
    cuts.add(interval.end);
    if (place !== null) add(place, interval);
    if (attitude !== null) add(attitude, interval);
    for (const curve of coordinates) if (curve !== null) add(curve, interval);
    for (const part of parted ?? []) {
      add(part.place, interval);
      add(part.attitude, interval);
    }
  }
  return [...cuts];

  function add(
    { coefficients, repeats, times, width }: IAutoMovieStagedCurve,
    { start, end }: IAutoMovieMotionInterval,
  ): void {
    const passes: number = repeats?.count ?? 1;
    const period: number = times[times.length - 1]! - times[0]!;
    const first: number = Math.max(
      0,
      Math.floor((start - times[0]!) / period) - 1,
    );
    const last: number = Math.min(
      passes - 1,
      Math.ceil((end - times[0]!) / period) + 1,
    );
    for (let knot: number = 0; knot + 1 < times.length; ++knot) {
      const span: number = times[knot + 1]! - times[knot]!;
      const offsets: number[] = [0];
      for (let axis: number = 0; axis < width; ++axis)
        offsets.push(...AutoMovieGeometryCubicPieceOperations.cubicTurns(
          coefficients,
          4 * (width * knot + axis),
          0,
          span,
        ));
      for (let pass: number = first; pass <= last; ++pass) {
        const from: number = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(
          times,
          knot,
          pass,
        );
        for (const offset of offsets) {
          const second: number = from + offset;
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
