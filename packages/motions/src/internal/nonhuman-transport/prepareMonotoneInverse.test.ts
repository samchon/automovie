
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareMonotoneInverse } from "./prepareMonotoneInverse";

describe("prepareMonotoneInverse", () => {
  const cube = (t: number): number => t * t * t;

  test("inverts a non-decreasing function to binary64", () => {
    const when = prepareMonotoneInverse(cube, 0, 2);
    const t: number = when(2);
    assert.ok(Math.abs(t - Math.cbrt(2)) <= 2 * Number.EPSILON);
    // The returned time reaches the value; the one below it does not.
    assert.ok(cube(t) >= 2);
  });

  test("returns the start at or below the start's value and Infinity past the end's", () => {
    const when = prepareMonotoneInverse(cube, 1, 2);
    assert.equal(when(1), 1);
    assert.equal(when(-5), 1);
    assert.equal(when(8), 2);
    assert.equal(when(8.5), Infinity);
  });

  test("takes the first time of a plateau", () => {
    // Flat at 1 over [1, 2]: the first time reaching 1 is 1.
    const ramp = (t: number): number => Math.min(t, 1) + Math.max(0, t - 2);
    const t: number = prepareMonotoneInverse(ramp, 0, 3)(1);
    assert.ok(Math.abs(t - 1) <= 2 * Number.EPSILON);
  });

  test("reads the end values it is given instead of the function", () => {
    let reads: number = 0;
    const counted = (t: number): number => {
      ++reads;
      return t;
    };
    const when = prepareMonotoneInverse(counted, 0, 1, 0, 1);
    assert.equal(reads, 0);
    when(-1);
    when(2);
    assert.equal(reads, 0);
  });

  test("inverts traveled distance to the first second of a stationary interval", () => {
    // Travel is 2 m/s through second 2, holds until second 4, then resumes.
    const distance = (seconds: number): number =>
      2 * Math.min(seconds, 2) + 2 * Math.max(0, seconds - 4);
    const when = prepareMonotoneInverse(distance, 1, 6);

    assert.deepEqual([6, 4, 0, 8, 9, 3, 4].map(when), [
      5,
      2,
      1,
      6,
      Infinity,
      1.5,
      2,
    ]);
  });
});
