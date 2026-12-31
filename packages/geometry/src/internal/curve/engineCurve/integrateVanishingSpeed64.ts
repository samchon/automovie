import type { IAutoMovieCurveLengthMeasurement64 } from "@automovie/interface";

import { GAUSS_LEGENDRE_8 } from "../../numeric-integration/GAUSS_LEGENDRE_8";
import { roundingBound } from "../../scalar-arithmetic/roundingBound";
import { boundSpeedRule64 } from "./boundSpeedRule64";

/** Steps towards the place of least speed. The digits double with each step near a place of none. */
const STEPS: number = 5;

/**
 * Greatest distance of the taken out place from the middle of the part, in half widths. From there
 * the speed changes by an eighth, which eight nodes integrate to the last digit without help.
 */
const FARTHEST: number = 8;

/**
 * Half units by which rounding can move the length of a part, relative to its width times the
 * largest product of the two factors.
 *
 * Fewer than 30 rounded operations lead from the coefficients to a weighted product and to the
 * borders of a side. The stored nodes add 18, the stored weights 36 and the speed that is left out 8.
 */
const OPERATIONS: number = 128;

/**
 * Integrate the length of `q0 + q1 z + q2 z^2` over a part on which it nearly vanishes, with a
 * bound of the error. Returns `null` where the bound would exceed the target.
 *
 * For any place s the velocity is `(z - s)(q1 + s q2 + q2 z)` plus its value at s. Its length
 * differs from that of the product by at most the speed at s. The linear factor keeps its sign on
 * either side of s, and the other factor is smooth where the whole speed has a corner. So a part
 * need not be halved towards a place without speed.
 *
 * @param velocity The coefficients `q0`, `q1` and `q2`, three components each, for `z` from -1 to 1.
 * @param width Width of the part in the parameter of the integral.
 * @param target Error that is allowed besides that of rounding.
 */
export function integrateVanishingSpeed64(
  velocity: Float64Array,
  width: number,
  target: number,
): IAutoMovieCurveLengthMeasurement64 | null {
  let s: number = 0;
  for (let i: number = 0; i < STEPS; ++i) {
    let along: number = 0;
    let square: number = 0;
    for (let k: number = 0; k < 3; ++k) {
      const slope: number = velocity[3 + k]! + 2 * s * velocity[6 + k]!;
      along += valueAt(velocity, s, k) * slope;
      square += slope * slope;
    }
    if (square === 0) return null;
    s = Math.max(-FARTHEST, Math.min(FARTHEST, s - along / square));
  }
  // The identity holds for any place, so a place beside an end moves there and leaves one side.
  if (Math.abs(Math.abs(s) - 1) <= 4 * Number.EPSILON) s = s < 0 ? -1 : 1;

  let missed: number = 0;
  let q11: number = 0;
  let q22: number = 0;
  for (let k: number = 0; k < 3; ++k) {
    const value: number = valueAt(velocity, s, k);
    missed += value * value;
    q11 += velocity[3 + k]! * velocity[3 + k]!;
    q22 += velocity[6 + k]! * velocity[6 + k]!;
  }
  // Squares decide first, because most parts end here.
  if (4 * width * width * missed > target * target) return null;
  const least: number = Math.sqrt(missed);
  const n2: number = Math.sqrt(q22);

  const inside: boolean = Math.abs(s) < 1;
  const sides: readonly ISide[] = inside
    ? [sideOf(velocity, s, -1, s), sideOf(velocity, s, s, 1)]
    : [sideOf(velocity, s, -1, 1)];
  let bound: number = width * least;
  for (const { half, level, factor } of sides) {
    let e00: number = 0;
    let e01: number = 0;
    let e11: number = 0;
    for (let k: number = 0; k < 3; ++k) {
      e00 += factor[k]! * factor[k]!;
      e01 += factor[k]! * factor[3 + k]!;
      e11 += factor[3 + k]! * factor[3 + k]!;
    }
    bound += boundSpeedRule64(
      Math.sqrt(e00), half * n2, 0, e00, e01, 0, e11, 0, 0,
      width * half, target / 2, Math.abs(level), half,
    );
    if (bound > target) return null;
  }

  let length: number = 0;
  for (const { half, level, factor } of sides) {
    let sum: number = 0;
    for (let i: number = 0; i < GAUSS_LEGENDRE_8.nodes.length; ++i) {
      const y: number = GAUSS_LEGENDRE_8.nodes[i]!;
      const a: number = factor[0]! + y * factor[3]!;
      const b: number = factor[1]! + y * factor[4]!;
      const c: number = factor[2]! + y * factor[5]!;
      sum += GAUSS_LEGENDRE_8.weights[i]! *
        (Math.abs(level + half * y) * Math.sqrt(a * a + b * b + c * c));
    }
    length += ((width * half) / 2) * sum;
  }
  const far: number = 1 + Math.abs(s);
  const largest: number = far * (Math.sqrt(q11) + far * n2);
  return {
    lengthMm: length,
    differenceMm: bound + width * roundingBound(OPERATIONS, least + largest),
  };
}

/** One side of the place that was taken out, or the whole part where the place lies outside. */
interface ISide {
  /** Half of its width, where the part has a half width of 1. */
  readonly half: number;

  /** The linear factor in the middle of the side. It changes by `half` up to an end. */
  readonly level: number;

  /** The other factor in the middle of the side and its change up to an end, three components each. */
  readonly factor: Float64Array;
}

function sideOf(velocity: Float64Array, s: number, from: number, to: number): ISide {
  const middle: number = (from + to) / 2;
  const half: number = (to - from) / 2;
  const factor: Float64Array = new Float64Array(6);
  for (let k: number = 0; k < 3; ++k) {
    factor[k] = velocity[3 + k]! + s * velocity[6 + k]! + middle * velocity[6 + k]!;
    factor[3 + k] = half * velocity[6 + k]!;
  }
  return { half, level: middle - s, factor };
}

/** One component of the velocity at a place. */
function valueAt(velocity: Float64Array, z: number, k: number): number {
  return velocity[k]! + z * (velocity[3 + k]! + z * velocity[6 + k]!);
}
