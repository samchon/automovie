import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { turnHumanDigitTowardPalm } from "./turnHumanDigitTowardPalm";

const TOLERANCE: number = 1e-12;

describe("turnHumanDigitTowardPalm", () => {
  test("turns in the plane of the direction and the palmar, using only the palmar's part across the direction", () => {
    // The palmar leans along the digit; only its component across the digit
    // decides the plane, so 90 degrees lands on +y.
    near(turnHumanDigitTowardPalm([1, 0, 0], [0.5, 2, 0], 90), [0, 1, 0]);
    near(turnHumanDigitTowardPalm([1, 0, 0], [0.5, 2, 0], 30), [Math.sqrt(3) / 2, 0.5, 0]);
    near(turnHumanDigitTowardPalm([0, 0, 1], [0, -3, 0], 60), [0, -Math.sqrt(3) / 2, 0.5]);
  });

  test("keeps the direction at zero degrees and returns a unit vector", () => {
    near(turnHumanDigitTowardPalm([0, 1, 0], [0, 0, 1], 0), [0, 1, 0]);
    const turned: AutoMovieVector3Tuple = turnHumanDigitTowardPalm([0.6, 0.8, 0], [0, 0, 5], 47);
    assert.ok(Math.abs(AutoMovieGeometryMath.hypot(...turned) - 1) <= TOLERANCE);
  });
});

function near(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - expected[k]!) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
