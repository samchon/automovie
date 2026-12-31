import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import { asinBinary64 } from "../binary64/binary64Operations/asinBinary64";
import {
  type IMotionKeyFraction,
  MOTION_KEY_ONE,
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  compareMotionKeyFractions,
  divideMotionKeyFractions,
  makeMotionKeyFraction,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  scaleMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { UnresolvedWaterDepth } from "./UnresolvedWaterDepth";

// Maximize base minus support plus one cosine on the closed wet interval.
// Only maxima nearest the lower support can win among successive periods.
export function singleWaveDepth(
  start: IMotionKeyFraction, end: IMotionKeyFraction,
  left: IMotionKeyFraction, right: IMotionKeyFraction,
  amplitude: IMotionKeyFraction,
): number | UnresolvedWaterDepth {
  if (compareMotionKeyFractions(start, end) > 0) return singleWaveDepth(end, start, right, left, amplitude);
  const low = compareMotionKeyFractions(left, right) >= 0 ? left : right;
  const ceiling = addMotionKeyFractions(low, amplitude);
  if (amplitude.numerator === 0n ||
      (start.numerator === 0n && left === low) || (end.numerator === 0n && right === low))
    return roundMotionKeyFraction(ceiling, 1);
  let lower = MOTION_KEY_ZERO;
  let upper = MOTION_KEY_ZERO;
  function sample(phase: IMotionKeyFraction, offset: IMotionKeyFraction, radius = MOTION_KEY_ZERO): void {
    const [min, max] = cosineBounds(phase);
    const witness = addMotionKeyFractions(offset, multiplyMotionKeyFractions(amplitude, min));
    // At an interior extremum the derivative vanishes, so the error in
    // evaluating a nearby point is at most amplitude times radius² / 2.
    const bound = addMotionKeyFractions(offset, multiplyMotionKeyFractions(amplitude, addMotionKeyFractions(max, scaleMotionKeyFraction(multiplyMotionKeyFractions(radius, radius), 1n, 2n))));
    if (compareMotionKeyFractions(witness, lower) > 0) lower = witness;
    if (compareMotionKeyFractions(bound, upper) > 0) upper = bound;
  }
  function result(): number | UnresolvedWaterDepth {
    const lo = roundMotionKeyFraction(lower, 1);
    const hi = roundMotionKeyFraction(compareMotionKeyFractions(upper, ceiling) < 0 ? upper : ceiling, 1);
    return hi > lo ? new UnresolvedWaterDepth(lo, hi) : lo;
  }
  const delta = subtractMotionKeyFractions(end, start);
  if (!delta.numerator) {
    sample(start, low);
    return result();
  }
  const gradient = divideMotionKeyFractions(subtractMotionKeyFractions(right, left), delta);
  const slope = divideMotionKeyFractions(gradient, amplitude);
  if (slope.numerator > -slope.denominator && slope.numerator < slope.denominator) {
    // asinBinary64 has less than one ulp error. Enclose both the input
    // quotient and the angle, then account for either sign of the cycle.
    const angle = (up: boolean): IMotionKeyFraction => slope.numerator === 0n ? MOTION_KEY_ZERO :
      toMotionKeyFraction(adjacentFloat64(asinBinary64(roundMotionKeyFraction(slope, up ? 1 : -1)), up));
    const minAngle = angle(false);
    const maxAngle = angle(true);
    const turnLo = toMotionKeyFraction(2 * Math.PI);
    const turnHi = toMotionKeyFraction(adjacentFloat64(2 * Math.PI, true));
    const last = gradient.numerator >= 0n;
    const gap = last ? subtractMotionKeyFractions(end, minAngle) : subtractMotionKeyFractions(start, maxAngle);
    const ratio = divideMotionKeyFractions(gap, (gap.numerator >= 0n) === last ? turnLo : turnHi);
    let cycle = ratio.numerator / ratio.denominator;
    if (ratio.numerator % ratio.denominator !== 0n) {
      if (last && ratio.numerator < 0n) --cycle;
      if (!last && ratio.numerator > 0n) ++cycle;
    }
    // A bracket straddling the preferred end can include a maximum just
    // outside the interval. Also consider the next one in that case.
    for (let attempt = 0; attempt < 2; ++attempt) {
      const lo = addMotionKeyFractions(minAngle, scaleMotionKeyFraction(cycle >= 0n ? turnLo : turnHi, cycle));
      const hi = addMotionKeyFractions(maxAngle, scaleMotionKeyFraction(cycle >= 0n ? turnHi : turnLo, cycle));
      if (compareMotionKeyFractions(lo, end) > 0 || compareMotionKeyFractions(hi, start) < 0) break;
      const interior = compareMotionKeyFractions(lo, start) >= 0 && compareMotionKeyFractions(hi, end) <= 0;
      if (interior && slope.numerator === 0n) return roundMotionKeyFraction(ceiling, 1);
      const phase = compareMotionKeyFractions(lo, start) < 0 ? start : lo;
      sample(phase, addMotionKeyFractions(left, multiplyMotionKeyFractions(gradient, subtractMotionKeyFractions(phase, start))), subtractMotionKeyFractions(hi, lo));
      if (interior || (last ? compareMotionKeyFractions(hi, end) <= 0 : compareMotionKeyFractions(lo, start) >= 0)) break;
      if (attempt === 1) upper = ceiling;
      cycle += last ? -1n : 1n;
    }
  }
  sample(start, left);
  sample(end, right);
  return result();
}

// Halve to [0,1] and enclose the alternating cosine series on a fixed
// grid. Each double-angle step can amplify error by four, so reserve two
// bits per halving in addition to two significands and guard bits.
function cosineBounds(phase: IMotionKeyFraction): [IMotionKeyFraction, IMotionKeyFraction] {
  if (phase.numerator === 0n) return [MOTION_KEY_ONE, MOTION_KEY_ONE];
  const magnitude = phase.numerator < 0n ? -phase.numerator : phase.numerator;
  let denominator = phase.denominator;
  let halves = 0;
  while (denominator < magnitude) {
    denominator <<= 1n;
    ++halves;
  }
  const unit = 1n << BigInt(128 + 2 * halves);
  const x = magnitude * unit / denominator;
  const square = x * x;
  let lo = unit;
  let hi = unit;
  let termLo = unit;
  let termHi = unit;
  for (let n = 2n; ; n += 2n) {
    const divisor = n * (n - 1n) * unit * unit;
    termLo = termLo * square / divisor;
    termHi = (termHi * square + divisor - 1n) / divisor;
    if (termHi <= 1n) break;
    if (n % 4n === 2n) {
      lo -= termHi;
      hi -= termLo;
    } else {
      lo += termLo;
      hi += termHi;
    }
  }
  // First omitted term and argument truncation cost one grid unit each.
  lo -= 2n;
  hi += 2n;
  for (let i = 0; i < halves; ++i) {
    const a = lo * lo;
    const b = hi * hi;
    const least = lo <= 0n && hi >= 0n ? 0n : a < b ? a : b;
    lo = 2n * least / unit - unit;
    hi = (2n * (a > b ? a : b) + unit - 1n) / unit - unit;
    if (hi > unit) hi = unit;
  }
  return [makeMotionKeyFraction(lo, unit), makeMotionKeyFraction(hi > unit ? unit : hi, unit)];
}
