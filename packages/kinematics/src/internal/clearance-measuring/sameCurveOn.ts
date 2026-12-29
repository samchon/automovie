import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/**
 * Whether two staged curves agree bit-for-bit on every knot, piece start, coefficient
 * and rest value observable inside `interval` (including `-0` vs `+0`).
 */
export function sameCurveOn(
  a: IAutoMovieStagedCurve | null,
  b: IAutoMovieStagedCurve | null,
  interval: IAutoMovieMotionInterval,
): boolean {
  if (a === b) return true;
  if (a === null || b === null || a.kind !== b.kind || a.width !== b.width)
    return false;
  if (a.repeats || b.repeats) return sameCurveWhole(a, b);
  const at: Float64Array = a.times;
  const bt: Float64Array = b.times;
  const nA: number = at.length - 1;
  const nB: number = bt.length - 1;
  if (nA < 1 || nB < 1) return sameCurveWhole(a, b);
  const ac: Float64Array = a.coefficients;
  const bc: Float64Array = b.coefficients;
  const width: number = a.width;
  const stride: number = 4 * width;
  const samePiece = (pa: number, pb: number): boolean => {
    const offA: number = pa * stride;
    const offB: number = pb * stride;
    for (let k: number = 0; k < stride; ++k)
      if (!Object.is(ac[offA + k], bc[offB + k])) return false;
    if (Object.is(at[pa], bt[pb])) return true;
    // A constant piece with zero derivatives and no -0 constant evaluates to identical bits from any start knot.
    for (let c: number = 0; c < width; ++c) {
      const base: number = offA + 4 * c;
      if (
        Object.is(ac[base], -0) ||
        ac[base + 1] !== 0 ||
        ac[base + 2] !== 0 ||
        ac[base + 3] !== 0
      )
        return false;
    }
    return true;
  };
  const sameInitial = (): boolean => {
    for (let c: number = 0; c < width; ++c)
      if (!Object.is(ac[4 * c], bc[4 * c])) return false;
    return true;
  };
  const sameTerminal = (): boolean => {
    if (a.terminal === b.terminal) return true;
    if (!a.terminal || !b.terminal) return false;
    return sameNumbers(a.terminal, b.terminal);
  };
  const sameAfterEnd = (): boolean => {
    if (a.terminal || b.terminal) return sameTerminal();
    return Object.is(at[nA], bt[nB]) && samePiece(nA - 1, nB - 1);
  };
  const { start, end } = interval;
  if (start === end) {
    for (const side of SIDES) {
      const pa: number = locatePiece(at, start, side);
      const pb: number = locatePiece(bt, start, side);
      if (pa < 0 || pb < 0) {
        if (pa >= 0 || pb >= 0 || !sameInitial()) return false;
        continue;
      }
      if (pa >= nA || pb >= nB) {
        if (pa < nA || pb < nB || !sameAfterEnd()) return false;
        continue;
      }
      if (!samePiece(pa, pb)) return false;
    }
    return true;
  }
  const aFirst: number = at[0]!;
  const bFirst: number = bt[0]!;
  // Pre-start rest region before the first knot.
  if (start < aFirst || start < bFirst) {
    if (!sameInitial()) return false;
    const aStartsIn: boolean = aFirst < end;
    const bStartsIn: boolean = bFirst < end;
    if (aStartsIn !== bStartsIn) return false;
    if (!aStartsIn) return true;
    if (!Object.is(aFirst, bFirst)) return false;
  }
  const pa0: number = start < aFirst ? 0 : locatePiece(at, start, "right");
  const pb0: number = start < bFirst ? 0 : locatePiece(bt, start, "right");
  // Entire interval lies at or after the last knot.
  if (pa0 >= nA || pb0 >= nB) {
    if (pa0 < nA || pb0 < nB) return false;
    return sameAfterEnd();
  }
  const aLast: number = at[nA]!;
  const bLast: number = bt[nB]!;
  const aEndsBefore: boolean = aLast < end;
  const bEndsBefore: boolean = bLast < end;
  if (aEndsBefore !== bEndsBefore) return false;
  const lastA: number = aEndsBefore ? nA - 1 : locatePiece(at, end, "left");
  const lastB: number = bEndsBefore ? nB - 1 : locatePiece(bt, end, "left");
  const count: number = lastA - pa0;
  if (count !== lastB - pb0 || count < 0) return false;
  for (let k: number = 0; k <= count; ++k) {
    const pa: number = pa0 + k;
    const pb: number = pb0 + k;
    if (!samePiece(pa, pb)) return false;
    if ((pa < lastA || aEndsBefore) && !Object.is(at[pa + 1], bt[pb + 1]))
      return false;
  }
  if (aEndsBefore) return sameTerminal();
  if ((aLast === end || bLast === end) && (a.terminal || b.terminal))
    return sameTerminal();
  return true;
}

const SIDES: readonly ("right" | "left")[] = ["right", "left"];

function sameCurveWhole(
  a: IAutoMovieStagedCurve,
  b: IAutoMovieStagedCurve,
): boolean {
  if (a === b) return true;
  if (
    a.kind !== b.kind ||
    a.width !== b.width ||
    !sameNumbers(a.times, b.times) ||
    !sameNumbers(a.coefficients, b.coefficients)
  )
    return false;
  if (a.terminal !== b.terminal) {
    if (!a.terminal || !b.terminal || !sameNumbers(a.terminal, b.terminal))
      return false;
  }
  if (!a.repeats || !b.repeats) return a.repeats === b.repeats;
  return (
    Object.is(a.repeats.count, b.repeats.count) &&
    sameNumbers(a.repeats.rise, b.repeats.rise)
  );
}

function sameNumbers(a: Float64Array, b: Float64Array): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i)
    if (!Object.is(a[i], b[i])) return false;
  return true;
}

/**
 * Locate the piece index covering `second` on `side` for a non-repeating curve:
 * - `-1` before the first knot (or at `times[0]` from `"left"`)
 * - `times.length - 1` after the last knot (or at `times.at(-1)` from `"right"`)
 * - `p` in `0 .. times.length - 2` otherwise.
 */
function locatePiece(
  times: Float64Array,
  second: number,
  side: "left" | "right",
): number {
  const n: number = times.length - 1;
  if (side === "right") {
    if (second < times[0]!) return -1;
    if (second >= times[n]!) return n;
    let low: number = 0;
    let high: number = n - 1;
    while (low < high) {
      const mid: number = (low + high + 1) >>> 1;
      if (times[mid]! <= second) low = mid;
      else high = mid - 1;
    }
    return low;
  }
  if (second <= times[0]!) return -1;
  if (second > times[n]!) return n;
  let low: number = 0;
  let high: number = n - 1;
  while (low < high) {
    const mid: number = (low + high) >>> 1;
    if (times[mid + 1]! < second) low = mid + 1;
    else high = mid;
  }
  return low;
}
