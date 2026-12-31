import {
  type AutoMovieCubicBezierControls3,
  type IAutoMovieCurveLengthMeasurement64,
  type IAutoMovieWorkObserver,
} from "@automovie/interface";

import { decomposeFiniteBinary64 } from "../../binary64/binary64Operations/decomposeFiniteBinary64";
import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";
import { GAUSS_LEGENDRE_8 } from "../../numeric-integration/GAUSS_LEGENDRE_8";
import { roundingBound } from "../../scalar-arithmetic/roundingBound";
import { boundSpeedRule64 } from "./boundSpeedRule64";
import { changeSpeedSquare64 } from "./changeSpeedSquare64";
import { integrateVanishingSpeed64 } from "./integrateVanishingSpeed64";

/**
 * Half units by which rounding can move a length, relative to the largest speed.
 *
 * Fewer than 44 rounded operations lead from the controls to a weighted speed. Weights whose
 * sum is within 1e-15 of 2 add fewer than 5.
 */
const OPERATIONS: number = 64;

/**
 * Half units by which the rounded rule can miss the change of the speed over one part.
 *
 * Nodes and weights lie within 1e-15 of their published decimals, which round once more.
 */
const RULE_OPERATIONS: number = 56;

/** Half axis of the ellipse of parameter 2, below which the rule gives no bound. */
const SMALLEST_RADIUS: number = 1.25;

/**
 * Integrate one cubic span's speed with a bound on the error of the length.
 *
 * Eight Gauss-Legendre nodes measure a part whose bound fits half of the budget
 * left. Where the speed nearly vanishes, its linear factor is taken out first.
 * Any other part is halved. The bound exceeds the budget only by what
 * rounding leaves unresolved. Throws when a control difference overflows.
 * Controls in another unit give the length and its bound in that unit.
 *
 * @param budgetMm Error the span may add, millimetres.
 * @param work Charged the nodes of each part before it is bounded or measured.
 */
export function integrateCubicSpeed64(
  span: AutoMovieCubicBezierControls3,
  budgetMm: number,
  work?: IAutoMovieWorkObserver,
): IAutoMovieCurveLengthMeasurement64 {
  const steps: Float64Array = new Float64Array(9);
  let largest: number = 0;
  for (let i: number = 0; i < 3; ++i)
    for (let k: number = 0; k < 3; ++k) {
      const step: number = span[i + 1]![k]! - span[i]![k]!;
      steps[3 * i + k] = step;
      largest = Math.max(largest, Math.abs(step));
    }
  // Detects overflow of this code's own control differences, not an invalid
  // input.
  if (largest === Infinity)
    throw new Error("Cubic speed integration overflow");
  if (largest === 0) return { lengthMm: 0, differenceMm: 0 };

  // An exact power of two keeps every square below inside binary64.
  const exponent: number = Math.max(
    -1000,
    Math.min(1000, decomposeFiniteBinary64(largest).exponent + 52),
  );
  const shrink: number = powerOfTwo(-exponent);
  for (let k: number = 0; k < 9; ++k) steps[k] = steps[k]! * shrink;
  // The derivative is three times the quadratic whose controls are the steps.
  const unit: number = 3 * powerOfTwo(exponent);
  const peak: number = reach(steps);

  let length: number = 0;
  let error: number = roundingBound(OPERATIONS, peak);
  let remaining: number = Math.max(0, budgetMm / unit - error);
  const controls: Float64Array = new Float64Array(9);
  const lows: number[] = [0];
  const highs: number[] = [1];
  while (lows.length > 0) {
    work?.debit("operations", GAUSS_LEGENDRE_8.nodes.length);
    const low: number = lows.pop()!;
    const high: number = highs.pop()!;
    const width: number = high - low;
    blossom(steps, low, low, controls, 0);
    blossom(steps, low, high, controls, 3);
    blossom(steps, high, high, controls, 6);

    // On z in [-1, 1] the quadratic is q0 + q1 z + q2 z^2.
    let q00: number = 0;
    let q01: number = 0;
    let q02: number = 0;
    let q11: number = 0;
    let q12: number = 0;
    let q22: number = 0;
    for (let k: number = 0; k < 3; ++k) {
      const a: number = controls[k]!;
      const b: number = controls[3 + k]!;
      const c: number = controls[6 + k]!;
      const q0: number = (a + 2 * b + c) / 4;
      const q1: number = (c - a) / 2;
      const q2: number = (a - 2 * b + c) / 4;
      q00 += q0 * q0;
      q01 += q0 * q1;
      q02 += q0 * q2;
      q11 += q1 * q1;
      q12 += q1 * q2;
      q22 += q2 * q2;
      controls[k] = q0;
      controls[3 + k] = q1;
      controls[6 + k] = q2;
    }
    const target: number = Math.max(
      remaining / 2,
      roundingBound(1, peak) * width,
    );
    const middle: number = (low + high) / 2;
    const divisible: boolean = low < middle && middle < high;
    // The smallest ellipse that the rule admits and one coefficient alone already show that
    // neither bound below can fit, before any root is taken.
    const hopeless: boolean = divisible &&
      changeSpeedSquare64(SMALLEST_RADIUS, q01, q02, q11, q12, q22) > 0.98 * q00 &&
      width * width * Math.max(q00, q11, q22) > target * target;
    let n1: number = 0;
    let n2: number = 0;
    let bound: number = Infinity;
    if (!hopeless) {
      const n0: number = Math.sqrt(q00);
      n1 = Math.sqrt(q11);
      n2 = Math.sqrt(q22);
      // Neither the length of a part nor its rule exceeds its width times the
      // largest speed.
      bound = Math.min(
        width * (n0 + n1 + n2),
        boundSpeedRule64(n0, n1, n2, q00, q01, q02, q11, q12, q22, width, target),
      );
    }
    if (bound > target && divisible) {
      const vanishing: IAutoMovieCurveLengthMeasurement64 | null =
        integrateVanishingSpeed64(controls, width, target);
      if (vanishing === null) {
        lows.push(middle, low);
        highs.push(high, middle);
        continue;
      }
      const taken: number = vanishing.differenceMm + roundingBound(1, peak);
      length += vanishing.lengthMm;
      error += taken;
      remaining = Math.max(0, remaining - taken);
      continue;
    }
    let sum: number = 0;
    for (let i: number = 0; i < GAUSS_LEGENDRE_8.nodes.length; ++i) {
      const z: number = GAUSS_LEGENDRE_8.nodes[i]!;
      const x: number =
        controls[0]! + z * (controls[3]! + z * controls[6]!);
      const y: number =
        controls[1]! + z * (controls[4]! + z * controls[7]!);
      const w: number =
        controls[2]! + z * (controls[5]! + z * controls[8]!);
      sum += GAUSS_LEGENDRE_8.weights[i]! * Math.sqrt(x * x + y * y + w * w);
    }
    length += (width / 2) * sum;
    // Each part also rounds one more addition to the length, and its speed and slope
    // differ from a constant speed by at most these two lengths.
    const spent: number =
      bound +
      roundingBound(1, peak) +
      width *
        roundingBound(RULE_OPERATIONS, n1 + 2 * n2);
    error += spent;
    remaining = Math.max(0, remaining - spent);
  }
  return { lengthMm: length * unit, differenceMm: error * unit };
}

/** Read the quadratic's polar form at two parameters into three slots. */
function blossom(
  steps: Float64Array,
  s: number,
  t: number,
  out: Float64Array,
  at: number,
): void {
  const first: number = (1 - s) * (1 - t);
  const second: number = (1 - s) * t + s * (1 - t);
  const third: number = s * t;
  for (let k: number = 0; k < 3; ++k)
    out[at + k] =
      first * steps[k]! + second * steps[3 + k]! + third * steps[6 + k]!;
}

/** Largest length of three packed vectors. */
function reach(vectors: Float64Array): number {
  let largest: number = 0;
  for (let at: number = 0; at < 9; at += 3) {
    const x: number = vectors[at]!;
    const y: number = vectors[at + 1]!;
    const z: number = vectors[at + 2]!;
    largest = Math.max(largest, Math.sqrt(x * x + y * y + z * z));
  }
  return largest;
}
