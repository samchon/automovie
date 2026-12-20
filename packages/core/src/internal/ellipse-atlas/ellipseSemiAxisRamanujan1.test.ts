import { AutoMovieGeometryConicOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ellipseSemiAxisRamanujan1 } from "./ellipseSemiAxisRamanujan1";

const { ellipsePerimeterRamanujan1 } = AutoMovieGeometryConicOperations;

describe("ellipseSemiAxisRamanujan1", () => {
  test("gives an ellipse of the stated perimeter, longer or shorter than the known semi-axis", () => {
    for (const [a, b] of [
      [2, 1],
      [1, 2],
      [0.09, 0.07],
      [5, 0.01],
      [0.01, 5],
    ] as const) {
      const length: number = ellipsePerimeterRamanujan1(a, b);
      const found: number = ellipseSemiAxisRamanujan1(length, b);
      assert.ok(Math.abs(found - a) <= 1e-12 * Math.max(a, b));
      assert.ok(
        Math.abs(ellipsePerimeterRamanujan1(found, b) - length) <=
          1e-14 * length,
      );
    }
  });

  test("gives a circle its radius", () => {
    assert.ok(Math.abs(ellipseSemiAxisRamanujan1(2 * Math.PI * 3, 3) - 3) <= 1e-14);
  });

  test("scales with its lengths beyond the range of their squares", () => {
    const length: number = ellipsePerimeterRamanujan1(2, 1);
    for (const unit of [2 ** -600, 2 ** 600])
      assert.ok(
        Math.abs(ellipseSemiAxisRamanujan1(length * unit, unit) / unit - 2) <=
          1e-14,
      );
  });

  test("refuses a perimeter too short for the semi-axis, and what is no length", () => {
    const flat: number = ellipsePerimeterRamanujan1(1, 0);
    assert.throws(() => ellipseSemiAxisRamanujan1(0.99 * flat, 1), /No ellipse/);
    assert.throws(() => ellipseSemiAxisRamanujan1(0.1 * flat, 1), /No ellipse/);
    assert.throws(() => ellipseSemiAxisRamanujan1(0, 1), /positive perimeter/);
    assert.throws(() => ellipseSemiAxisRamanujan1(1, -1), /positive perimeter/);
    assert.throws(() => ellipseSemiAxisRamanujan1(NaN, 1), /positive perimeter/);
  });
});
