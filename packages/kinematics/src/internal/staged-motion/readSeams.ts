import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ISeam } from "./ISeam";
import { compareSides } from "./compareSides";

/** Read neighbouring pieces without expanding the passes outside the requested span. */
export function readSeams(curve: IAutoMovieStagedCurve) {
  const { times, coefficients, width, repeats } = curve;
  const last = times.length - 1;
  const count = repeats?.count ?? 1;
  const at = (second: number) => Cubic.locateCurvePiece(
    times,
    second,
    "right",
    count,
  );
  const knot = (pass: number, piece: number): number =>
    piece === last && pass + 1 < count
      ? Cubic.curveKnotSecond(times, 0, pass + 1)
      : Cubic.curveKnotSecond(times, piece, pass);
  const rising = repeats?.rise.some((value) => value !== 0);
  const read = (pass: number, piece: number): compareSides.IPiece => {
    const seconds = knot(pass, piece + 1) - knot(pass, piece);
    const first = piece * 4 * width;
    if (!rising || pass === 0) return { coefficients, first, seconds };
    const shifted = coefficients.slice(first, first + 4 * width);
    for (let c = 0; c < width; ++c)
      shifted[4 * c] = shifted[4 * c]! + repeats!.rise[c]! * pass;
    return { coefficients: shifted, first: 0, seconds };
  };
  const before = (pass: number, piece: number): compareSides.IPiece | null =>
    piece > 0
      ? read(pass, piece - 1)
      : pass > 0
        ? read(pass - 1, last - 1)
        : null;
  const rest = (
    one: compareSides.IPiece,
    seconds: number,
  ): compareSides.IPiece => ({
    coefficients: Float64Array.from({ length: 4 * width }, (_, i) =>
      (i % 4 ? 0 : Cubic.cubicValue(one.coefficients, one.first + i, seconds))),
    first: 0, seconds: one.seconds,
  });

  /** A root can explain a loose impact only at an interior knot where its rate changes. */
  function changesRate(second: number): boolean {
    const { pass, piece, outside, seconds } = at(second);
    if (outside || seconds !== 0) return false;
    const left = before(pass, piece);
    if (left === null) return false;
    const apart = compareSides(width, left, read(pass, piece));
    return apart.rate > apart.rateSpan;
  }

  /** A rise changes only the constant of a piece. */
  function insideMovement(second: number): boolean {
    const { piece, seconds, outside } = at(second);
    if (outside || seconds === 0) return false;
    for (let c = 0; c < width; ++c) {
      const i = 4 * (width * piece + c);
      if (
        coefficients[i +
        1] !== 0 ||
        coefficients[i +
        2] !== 0 ||
        coefficients[i +
        3] !== 0
      )
        return true;
    }
    return false;
  }

  /** Before the first knot and after the last one the value stays put. */
  function walk(
    { start, end }: IAutoMovieMotionInterval,
    what: string,
    visit: (seam: ISeam) => void,
  ): void {
    if (start >= knot(count - 1, last) || end <= times[0]!) return;
    const first = at(start);
    // Real knot differences may round differently in each pass. Reuse a
    // comparison only for the same pair of cubics and both exact durations.
    const smooth = !rising && count > 1
      ? new Map<number, readonly [number, number]>()
      : null;
    let left: compareSides.IPiece | null = null;
    for (let pass = first.pass; pass < count; ++pass) {
      for (let i = pass === first.pass ? first.piece : 0; i < last; ++i) {
        const second = knot(pass, i);
        if (second >= end) return;
        const right = read(pass, i);
        if (second > start) compare(second, left ?? rest(right, 0), right, left ? i : -1);
        left = right;
      }
    }
    const final = knot(count - 1, last);
    if (left && final < end) compare(final, left, rest(left, left.seconds));

    function compare(
      second: number,
      a: compareSides.IPiece,
      b: compareSides.IPiece,
      join: number = -1,
    ): void {
      const known = smooth?.get(join);
      if (known && known[0] === a.seconds && known[1] === b.seconds) return;
      const apart = compareSides(width, a, b);
      if (apart.value <= apart.valueSpan && apart.rate <= apart.rateSpan) {
        if (join >= 0) smooth?.set(join, [a.seconds, b.seconds]);
        return;
      }
      const sides: number[] = [];
      for (let c = 0; c < width; ++c)
        sides.push(Cubic.cubicValue(a.coefficients, a.first + 4 * c, a.seconds), b.coefficients[b.first + 4 * c]!);
      visit({ second, what, sides, ...apart });
    }
  }
  return { changesRate, insideMovement, walk };
}
