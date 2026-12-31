import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import { boundGap } from "../curve-writing/boundGap";
import { chordRest } from "../curve-writing/chordRest";
import { cubicAcceleration } from "../curve-writing/cubicAcceleration";
import { cubicRest } from "../curve-writing/cubicRest";
import { quadraticError } from "../curve-writing/quadraticError";
import { speedRest } from "../curve-writing/speedRest";
import { BOUND_ROUNDING } from "../staged-motion/BOUND_ROUNDING";

/**
 * Greatest sum of the shares by which a cubic through four evenly spaced seconds mixes the values at three of them,
 * over the half that begins at the fourth. It is 1.3528, near 0.62 of the first space.
 */
const MIXED: number = 1.36;

/**
 * Whether the bounded rates of a measure keep a cubic within a tolerance everywhere between the seconds that were read.
 *
 * Any one of the bounds is enough, and the one with the fewest readings comes first.
 *
 * 1. With the rate of the measure at both ends, the error is the rest that its fourth rate bounds. Read at the
 *    quarters too, the same holds of each gap beside what the value and the rate miss there.
 * 2. Without rates the error itself is compared with the cubic through four of the five quarter points. It leaves
 *    the fourth power of the gap over 24 times the fourth rate.
 * 3. No error grows faster than both curves change, so half of the widest gap bounds what is not read. This alone
 *    holds where the measure has a corner.
 * 4. On each quarter gap the error leaves its own chord by at most the sum of the two accelerations
 *    times the squared gap divided by eight.
 * 5. The quadratic through three errors on each half uses the actual two gaps after rounding.
 *    Where quarters coincide, the endpoints and a distinct interior reading can cover the whole.
 *
 * @param props.cubic Its four coefficients. It takes the first and the last of `misses` over from the measure.
 * @param props.seconds Length of the span.
 * @param props.misses How far it lies from the measure at both ends and at the quarters, with the uncertainty of each.
 * @param props.seen The greatest miss at every second that was read, with the uncertainty.
 * @param props.widest Greatest time between two such seconds.
 * @param props.rated Whether its rates at both ends are those of the measure.
 * @param props.drifts Reads how far its rate lies from that of the measure at the three inner quarters, or `null`
 *   where one has none.
 * @param props.greatest Bounds of the measure, as `ITraceProof.rates` gives them.
 */
export function coversTrace(props: {
  readonly cubic: Float64Array;
  readonly seconds: number;
  /** Actual offsets of the five readings and the longest gap between them. */
  readonly nodes: readonly number[];
  readonly gap: number;
  readonly misses: readonly [number, number, number, number, number];
  readonly seen: number;
  readonly widest: number;
  readonly rated: boolean;
  readonly drifts: () => readonly [number, number, number] | null;
  readonly greatest: Float64Array;
  readonly tolerance: number;
}): boolean {
  const { cubic, seconds, misses, seen, widest, rated, greatest, tolerance } = props;
  const fourth: number = greatest[4]!;
  const ends: number = Math.max(misses[0], misses[4]);
  if (rated && ends + cubicRest(fourth, seconds) <= tolerance) return true;

  // The rate of a cubic lies between the numbers that lead it.
  const leaves: number = cubic[1]!;
  const middle: number = leaves + cubic[2]! * seconds;
  const comes: number = AutoMovieGeometryCubicPieceOperations.cubicRate(cubic, 0, seconds);
  const steepest: number = Math.max(Math.abs(leaves), Math.abs(middle), Math.abs(comes));
  if (seen + speedRest(greatest[1]! + steepest, widest) <= tolerance) return true;

  const { gap, nodes } = props;
  // The error at a quarter bounds one end of each adjacent chord.
  // No fourth derivative is needed if the second already suffices.
  if (greatest[2]! < Infinity &&
    Math.max(...misses) + chordRest(greatest[2]! + cubicAcceleration(cubic, seconds), gap) <= tolerance) return true;
  if (gap > 0 && nodes.every((offset, i) => offset === i * gap)) {
    const rest: number = ((1 + BOUND_ROUNDING) * fourth * gap * gap * gap * gap) / 24;
    if (MIXED * Math.max(misses[1], misses[2], misses[3]) + ends + rest <= tolerance) return true;
  }
  if (greatest[3]! < Infinity) {
    const jerk = greatest[3]! + 6 * Math.abs(cubic[3]!);
    const half = nodes[2]!;
    const left = nodes[1]!;
    const right = nodes[3]!;
    if (left > 0 && left < half && half < right && right < seconds) {
      if (quadraticError(Math.max(misses[0], misses[1], misses[2]), jerk, left, half - left) <= tolerance &&
        quadraticError(Math.max(misses[2], misses[3], misses[4]), jerk, right - half, seconds - right) <= tolerance)
        return true;
    } else if (quadraticError(Math.max(ends, misses[2]), jerk, half, seconds - half) <= tolerance)
      return true;
  }

  // What the values miss and the fourth rate leaves cannot be made up for by the rates.
  if (!rated || seen + cubicRest(fourth, gap) > tolerance ||
    nodes.some((offset, i) => i > 0 && offset === nodes[i - 1])) return false;
  const read: readonly [number, number, number] | null = props.drifts();
  if (read === null) return false;
  const drifts: readonly number[] = [0, ...read, 0];
  return [0, 1, 2, 3].every((index) => boundGap(
    [misses[index]!, misses[index + 1]!],
    [drifts[index]!, drifts[index + 1]!],
    fourth,
    nodes[index + 1]! - nodes[index]!,
  ) <= tolerance);
}
