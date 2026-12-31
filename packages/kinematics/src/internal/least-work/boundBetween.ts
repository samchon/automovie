import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { RateBound } from "../mass-movement/RateBound";
import { BOUND_ROUNDING } from "../staged-motion/BOUND_ROUNDING";
import type { IFrameRates } from "./IFrameRates";
import { PRODUCT_WAYS } from "./PRODUCT_WAYS";
import { SETTLED } from "./SETTLED";
import { multiplyVariation } from "./multiplyVariation";

/**
 * Bound the rates of a frame at the weighted mean of others.
 *
 * Its place is their mean. The four numbers of its attitude are the leading direction `v` of the sum `N` of
 * all `w q q'`, whose value is `l`. The rates of `(N - l) v = 0` give those of `v` one after the other. The
 * part square to `v` is divided by the gap between `l` and the next value of `N`, and the part along `v`
 * follows from the unit length. No value of `N` moves faster than `N` itself, so the gap at the begin less
 * twice that way holds all along the part. While it stays open the direction cannot jump.
 *
 * `4 q q' - 1` is linear in the matrix of an attitude and at most three times as long, so three quarters of
 * the rates of the matrices bound those of `N`.
 *
 * @param weights One for each member, above 0.
 * @param members Bounds of the members.
 * @param begin Where they are at the begin of the part.
 * @param seconds Length of the part.
 * @returns `null` where two directions lead alike at the begin, and `shorter` where they may come to do so.
 * @reference Kato (1995), "Perturbation Theory for Linear Operators", II.2 and II.6: rates of a separated
 *   eigenvalue and its eigenvector.
 */
export function boundBetween(
  weights: readonly number[],
  members: readonly IFrameRates[],
  begin: readonly IAutoMovieRigidTransform[],
  seconds: number,
): RateBound {
  const total: number = weights.reduce((sum: number, weight: number): number => sum + weight, 0);
  const shares: readonly number[] = weights.map((weight: number): number => weight / total);
  const gap: number = gapOf(shares, weights, begin);
  if (gap <= SETTLED) return null;

  const place: Float64Array = new Float64Array(5);
  const sum: Float64Array = new Float64Array(5);
  for (const [member, share] of shares.entries())
    for (let order: number = 0; order < place.length; ++order) {
      place[order]! += share * members[member]!.place[order]!;
      sum[order]! += (3 / 4) * share * members[member]!.turn[order]!;
    }
  const least: number = gap - 2 * seconds * sum[1]!;
  if (least <= SETTLED) return "shorter";

  // The rates of the greatest value and of its direction.
  const value: Float64Array = new Float64Array(5);
  const direction: Float64Array = Float64Array.of(1, 0, 0, 0, 0);
  for (let order: number = 1; order < direction.length; ++order) {
    let across: number = sum[order]!;
    let along: number = 0;
    for (let j: number = 1; j < order; ++j) {
      const ways: number = PRODUCT_WAYS[order]![j]!;
      across += ways * (sum[j]! + value[j]!) * direction[order - j]!;
      along += ways * direction[j]! * direction[order - j]!;
    }
    value[order] = across;
    direction[order] = AutoMovieGeometryMath.hypot(across / least, along / 2);
  }
  // An attitude takes these numbers twice.
  const widen = (rate: number): number => (1 + BOUND_ROUNDING) * rate;
  return {
    place: place.map(widen),
    turn: multiplyVariation(direction, direction).map(widen),
  };
}

/**
 * Bound from below the gap between the two greatest values of the sum, seen from the mean attitude.
 *
 * There the sum has the value of the mean, a block of three square to it, and what couples both. That is 0
 * for an exact mean, and taking it out moves no value by more than its length.
 */
function gapOf(
  shares: readonly number[],
  weights: readonly number[],
  begin: readonly IAutoMovieRigidTransform[],
): number {
  const mean: IAutoMovieQuaternion | null = AutoMovieGeometryQuaternion.averageRotationsChordal(
    begin.map(({ rotation }) => rotation),
    weights,
  );
  if (mean === null) return 0;
  const back: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(mean);
  const block: Float64Array = new Float64Array(9);
  const couples: Float64Array = new Float64Array(3);
  let leads: number = 0;
  for (const [member, share] of shares.entries()) {
    const { x, y, z, w } = AutoMovieGeometryQuaternion.multiply(
      back,
      AutoMovieGeometryQuaternion.normalize(begin[member]!.rotation),
    );
    const turned: readonly number[] = [x, y, z];
    leads += share * w * w;
    for (let row: number = 0; row < 3; ++row) {
      couples[row]! += share * w * turned[row]!;
      for (let column: number = 0; column < 3; ++column)
        block[3 * row + column]! += share * turned[row]! * turned[column]!;
    }
  }
  return leads - greatestOf(block) - 2 * lengthOf(couples) - BOUND_ROUNDING;
}

/**
 * Bound the greatest value of a symmetric matrix of three rows without a negative value, by the length of its
 * eighth power. The bound is exact for one direction, and at most 8% over for three equal ones.
 */
function greatestOf(matrix: Float64Array): number {
  const size: number = lengthOf(matrix);
  if (size === 0) return 0;
  let power: Float64Array = matrix.map((entry: number): number => entry / size);
  for (let round: number = 0; round < 3; ++round) {
    const { length } = power;
    const last: Float64Array = power;
    power = new Float64Array(length);
    for (let row: number = 0; row < 3; ++row)
      for (let column: number = 0; column < 3; ++column)
        for (let k: number = 0; k < 3; ++k)
          power[3 * row + column]! += last[3 * row + k]! * last[3 * k + column]!;
  }
  return size * Math.sqrt(Math.sqrt(Math.sqrt(lengthOf(power))));
}

function lengthOf(numbers: Float64Array): number {
  return Math.sqrt(numbers.reduce((sum: number, one: number): number => sum + one * one, 0));
}
