import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { fadeSecond } from "./fadeSecond";

/** Goes by 10 units each second up to 2 s and comes to rest at 3 s with an acceleration of -10. */
const COURSE: IAutoMovieStagedCurve = {
  kind: "scalar", width: 1, times: Float64Array.of(0, 2, 3),
  coefficients: Float64Array.of(0, 10, 0, 0, 20, 10, -5, 0),
};

/** A difference in the rate alone. */
const faster = (rate: number): { readonly value: number; readonly rate: number } => ({ value: 0, rate });

test("a gain that its limit lets run out by the next boundary ends there", (): void => {
  // Over 0.5 s it takes 4 x 10 / 0.5 = 80.
  for (const curve of [COURSE, null]) assert.equal(fadeSecond(curve, 1.5, faster(-10), 100, 2, 3), 2);
});

test("a gain takes the time that its limit asks for", (): void => {
  // 4 x 10 / 40 = 1 s, and at 2.5 s it slows down by 20 beside the 10 of the course.
  for (const curve of [COURSE, null]) assert.equal(fadeSecond(curve, 1.5, faster(-10), 40, 2, 3), 2.5);
  // From 2 s on the course itself slows down by 10, which leaves 30 of 40 to a gain that slows down with it.
  assert.equal(fadeSecond(COURSE, 2, faster(6), 40, 2.1, 3), 2.8);
});

test("a gain that sharpens the course at its end takes longer", (): void => {
  // Over 2/3 s it would begin with 60, and end with 30 on a course that slows down by 40 there. The 20 that are
  // left take 2 x 10 / 20 = 1 s.
  const course: IAutoMovieStagedCurve = { ...COURSE, coefficients: Float64Array.of(0, 10, 0, 0, 20, 10, -20, 0) };
  assertNear(fadeSecond(course, 1.5, faster(-10), 60, 1.6, 9), 2.5);
});

test("a gain takes the time that the course leaves to it at each of its knots", (): void => {
  // Up to 2 s the course speeds up by 0 to 45 and stands behind it. Its begin alone would let a gain of 10 run out
  // within 4 x 10 / 80 = 0.5 s. At 2 s it adds 10 (6 x 0.5 / T - 4) / T, and 80 leave 35 to that from
  // 7 T^2 + 8 T - 6 = 0 on.
  const course: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(1.5, 2, 6), coefficients: Float64Array.of(0, 0, 0, 15, 1.875, 0, 0, 0),
  };
  assertNear(fadeSecond(course, 1.5, faster(10), 80, 1.6, 6), 1.5 + (-4 + Math.sqrt(58)) / 7);
});

test("a gain never lasts beyond the last second that it has", (): void => {
  assert.equal(fadeSecond(COURSE, 1.5, faster(-10), 1, 2, 2.75), 2.75);
});

test("a value that is apart comes back within the limit on both sides alike", (): void => {
  // At rest on both ends, 15 units take 6 x 15 / T^2 = 40 at the begin and at the end.
  for (const value of [15, -15]) assertNear(fadeSecond(null, 1, { value, rate: 0 }, 40, 1.1, 9), 2.5);
  // Over 2 s it needs 6 x 15 / 4 = 22.5.
  assert.equal(fadeSecond(null, 1, { value: 15, rate: 0 }, 40, 3, 9), 3);
});

test("a rate that leads back shortens the way of a value, and one that leads away lengthens it", (): void => {
  // The end asks (6 x 10 - 2 x 10 T) / T^2 = 40, so 2 T^2 + T - 3 = 0, while the begin asks (60 - 40) / 1 = 20.
  assertNear(fadeSecond(null, 0, { value: 10, rate: -10 }, 40, 0.1, 9), 1);
  // The begin asks (60 + 40 T) / T^2 = 40, so 2 T^2 - 2 T - 3 = 0.
  assertNear(fadeSecond(null, 0, { value: 10, rate: 10 }, 40, 0.1, 9), (1 + Math.sqrt(7)) / 2);
});

test("a value that is apart takes longer where the course speeds up with it", (): void => {
  // The course speeds up by 10 all the time, which leaves 30 of 40 to the end: 6 x 5 / T^2 = 30.
  const course: IAutoMovieStagedCurve = { kind: "scalar", width: 1, times: Float64Array.of(0, 9), coefficients: Float64Array.of(0, 0, 5, 0) };
  assertNear(fadeSecond(course, 0, { value: 5, rate: 0 }, 40, 0.1, 9), 1);
  // Against the course it begins with 6 x 5 / T^2 = 30 as well.
  assertNear(fadeSecond(course, 0, { value: -5, rate: 0 }, 40, 0.1, 9), 1);
});

/** The seconds are sums of a few numbers near 1. */
function assertNear(value: number, expected: number): void {
  assert.ok(Math.abs(value - expected) <= 1e-12, `${value} instead of ${expected}`);
}
