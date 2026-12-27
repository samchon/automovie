import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { fadeSecond } from "./fadeSecond";
import { limitReturn } from "./limitReturn";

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

test("returning without overshoot may demand more acceleration than the joint allows", () => {
  // 10 degrees at -60 degrees/s. Finishing at -3x/v = 0.5 s takes 240 degrees/s²
  // at the start. With 105 available the first admissible duration from there is 2 s.
  for (const sign of [1, -1]) {
    const away = { value: sign * 10, rate: sign * -60 };
    assert.equal(fadeSecond(null, 0, away, 240, 0.5, 3), 0.5);
    assertNear(fadeSecond(null, 0, away, 105, 0.5, 3), 2);
  }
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

test("a correction ending in the last pass obeys the same acceleration as the isolated pass", (): void => {
  for (const count of [32, 64]) {
    const start = 3 * (count - 1);
    const curve = { ...COURSE, repeats: { count, rise: Float64Array.of(25) } };
    assert.equal(fadeSecond(curve, start + 1.5, faster(-10), 40, start + 2, start + 3), start + 2.5);
  }
});

test("a correction ending after a limit crossing obeys the kink in the allowance", () => {
  for (const sign of [1, -1]) {
    const course: IAutoMovieStagedCurve = {
      kind: "scalar", width: 1, times: Float64Array.of(0, 1, 2),
      coefficients: Float64Array.of(0, 0, 10, -10 / 3, 20 / 3, 10, 0, 0).map((n) => sign * n),
    };
    // At T=1 the sum passes at both ends, but at t=1/2 the base
    // reaches 10 and the correction still adds 1. Its first zero there
    // solves 4 T² - 15 T + 12 = 0.
    const away = { value: 2 * sign, rate: -sign };
    const span = fadeSecond(course, 0, away, 10, 1, 2);
    assertNear(span, (15 - Math.sqrt(33)) / 8);
    assert.equal(fadeSecond(course, 0, away, 10, 1.5, 2), 1.5);
    for (const t of [0, 0.5, 1, span]) {
      const base = sign * Math.max(20 - 20 * t, 0);
      const correction = away.value * (12 * t / span - 6) / (span * span) + away.rate * (6 * t / span - 4) / span;
      assert.ok(Math.abs(base + correction) <= Math.max(10, Math.abs(base)) + 1e-12);
    }
  }
});

test("a correction ending later queries both acceleration envelopes without scanning every knot again", () => {
  for (const count of [64, 128]) {
    for (const side of [1, -1] as const) {
      const envelope = limitReturn(10, side);
      let reads: number = 0;
      const ends: number[] = [];
      for (let i = 0; i < count; ++i) {
        const at: number = i / count;
        const base: number = side * (10 - 8 * at * at);
        envelope.add({ get at() { ++reads; return at; }, base });
        ends.push(base);
        const slope = side * ((i * 37) % 24 - 4);
        const point = envelope.worst(slope);
        const excess = (a: number, b: number) => side * (a * slope + b) - Math.max(10, Math.abs(b));
        assert.equal(excess(point.at, point.base), Math.max(...ends.map((b, j) => excess(j / count, b))));
      }
      assert.ok(reads <= count * (8 + 2 * Math.log2(count)), String(reads));
    }
  }
});
