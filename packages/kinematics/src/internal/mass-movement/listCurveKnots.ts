import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/**
 * Knots in a closed interval, in pass order. The last knot of one pass and
 * the first of the next may round to different seconds. Search the ends of
 * passes first, then the knots within each, so neither value is lost.
 *
 * @param repeatStart Whether later passes include their first knot too.
 */
export function listCurveKnots(
  { times, repeats }: IAutoMovieStagedCurve,
  from: number,
  to: number,
  repeatStart: boolean = true,
): number[] {
  const seconds: number[] = [];
  const count: number = repeats?.count ?? 1;
  const last: number = times.length - 1;
  if (last < 0 || from > to || times[0]! > to) return seconds;
  let first: number = 0;
  if (times[last]! < from) {
    let high: number = count;
    first = 1;
    while (first < high) {
      const middle: number = Math.floor((first + high) / 2);
      if (AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, last, middle) < from) first = middle + 1;
      else high = middle;
    }
  }
  for (let pass: number = first; pass < count; ++pass) {
    let knot: number = repeatStart || pass === 0 ? 0 : 1;
    if (knot > last) break;
    const start: number = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, knot, pass);
    if (start > to) break;
    if (start < from) {
      let high: number = times.length;
      ++knot;
      while (knot < high) {
        const middle: number = Math.floor((knot + high) / 2);
        if (AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, middle, pass) < from)
          knot = middle + 1;
        else high = middle;
      }
    } else {
      seconds.push(start);
      ++knot;
    }
    for (; knot <= last; ++knot) {
      const second: number = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, knot, pass);
      if (second > to) break;
      seconds.push(second);
    }
  }
  return seconds;
}
