import type { IAutoMovieQuaternion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { toMotionKeyFraction as fraction } from "../exact-polynomials/motionKeyFraction";
import { integerSqrt } from "../exact-polynomials/motionKeyFraction/integerSqrt";
import { normalize } from "../rotation/quaternion";
import { arcError } from "./arcError";
import { prepareArcRotation } from "./prepareArcRotation";
import { rotateFractions } from "./rotateFractions";

const BITS: bigint = 320n;
const scaled = (value: number): bigint => {
  const { numerator, denominator } = fraction(value);
  return (numerator << BITS) / denominator;
};
const list = ({ x, y, z, w }: IAutoMovieQuaternion): number[] => [x, y, z, w];

/** Halve the great circle. The normalized sum of two unit vectors is its middle, whatever its angle. */
function halve(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion, phase: number): bigint[] {
  const unit = (v: readonly bigint[]): bigint[] => {
    const root: bigint = integerSqrt(v.reduce((sum, x) => sum + x * x, 0n));
    return v.map((x) => (x << BITS) / root);
  };
  let left: bigint[] = unit(list(a).map(scaled));
  let right: bigint[] = unit(list(b).map(scaled));
  if (left.reduce((sum, x, i) => sum + x * right[i]!, 0n) < 0n) right = right.map((x) => -x);
  let rest: bigint = scaled(phase);
  for (let i: number = 0; i < 160 && rest !== 0n; ++i) {
    const middle: bigint[] = unit(left.map((x, k) => x + right[k]!));
    rest *= 2n;
    if (rest < 1n << BITS) right = middle;
    else {
      left = middle;
      rest -= 1n << BITS;
    }
  }
  return left;
}

test("arc samples keep the exact turn and its error when copied as plain data", () => {
  const position = { x: 0, y: 0, z: 0 };
  const arc = prepareArcRotation(
    { time: 0, position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    { time: 1, position, rotation: { x: 0, y: 0, z: 1, w: 0 } },
  );
  const point = [1n, 2n, 3n].map((numerator) => ({ numerator, denominator: 1n }));
  for (const t of [0.75, 1 / 3, 0.75]) {
    const sample = arc(t);
    const copy = structuredClone(sample);
    assert.ok(arcError(sample, 1) > 0);
    assert.equal(arcError(copy, 1), arcError(sample, 1));
    assert.deepEqual(rotateFractions(copy, point, false), rotateFractions(sample, point, false));
  }
});

test("the closed form of an arc gives the point of its halvings within 2^-117", () => {
  const half = { x: 0.5, y: 0.5, z: 0.5, w: 0.5 };
  const pairs: readonly (readonly [IAutoMovieQuaternion, IAutoMovieQuaternion])[] = [
    [{ x: 0, y: 0, z: 0, w: 1 }, { x: 0, y: 0, z: 1, w: 0 }],
    [normalize({ x: 0.1, y: -0.4, z: 0.3, w: 0.8 }), normalize({ x: -0.7, y: 0.2, z: 0.5, w: 0.1 })],
    [normalize({ x: 0.1, y: -0.4, z: 0.3, w: 0.8 }), normalize({ x: 0.1, y: -0.4, z: 0.31, w: 0.8 })],
    // Neighbours in the last place, a turn far below it, and the two sides of a half turn whose dot nearly cancels.
    [half, { ...half, w: 0.5 + Number.EPSILON / 2 }],
    [{ x: 0, y: 0, z: 0, w: 1 }, { x: 1e-60, y: 0, z: 0, w: 1 }],
    [half, { x: 0.5, y: -0.5, z: -0.5, w: 0.5 - Number.EPSILON / 4 }],
    [half, { x: 0.5, y: -0.5, z: -0.5, w: 0.5 + Number.EPSILON / 2 }],
  ];
  const place = (time: number, rotation: IAutoMovieQuaternion) => ({ time, position: { x: 0, y: 0, z: 0 }, rotation });
  for (const [a, b] of pairs) {
    const arc = prepareArcRotation(place(0, a), place(1, b));
    for (const phase of [powerOfTwo(-60), 1 / 3, 0.5, 0.7, 1 - Number.EPSILON / 2]) {
      const exact: readonly bigint[] = halve(a, b, phase);
      for (const [i, { numerator, denominator }] of arc(phase).arcComponents.entries()) {
        const off: bigint = (numerator << BITS) / denominator - exact[i]!;
        assert.ok((off < 0n ? -off : off) < 1n << (BITS - 117n), `${i} at ${phase} of ${JSON.stringify([a, b])}`);
      }
    }
  }
});
