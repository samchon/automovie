import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureCubicOvalPerimeter } from "./measureCubicOvalPerimeter";

describe("measureCubicOvalPerimeter", () => {
  test("measures a flat oval as four radii", () => {
    // With zero depth each quarter runs monotonically from x = a to 0, a
    // quadratic speed that eight Gauss-Legendre nodes integrate exactly.
    const perimeter: number = measureCubicOvalPerimeter(2, 0);
    assert.ok(Math.abs(perimeter - 4) <= 1e-14, `${perimeter}`);
  });

  test("measures the cubic circle within its known 0.03% radial error", () => {
    const perimeter: number = measureCubicOvalPerimeter(2, 2);
    assert.ok(Math.abs(perimeter / (2 * Math.PI) - 1) < 3e-4, `${perimeter}`);
  });

  test("scales linearly with both diameters", () => {
    assert.ok(
      Math.abs(
        measureCubicOvalPerimeter(6, 2) - 2 * measureCubicOvalPerimeter(3, 1),
      ) <= 1e-14,
    );
  });

  test("rejects a negative diameter", () => {
    assert.throws(
      () => measureCubicOvalPerimeter(-1, 1),
      /Nonnegative section diameters required/,
    );
  });
});
