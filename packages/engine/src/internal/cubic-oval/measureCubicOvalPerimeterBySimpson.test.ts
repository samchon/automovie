import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureCubicOvalPerimeterBySimpson } from "./measureCubicOvalPerimeterBySimpson";

describe("measureCubicOvalPerimeterBySimpson", () => {
  test("measures the cubic circle within its known 0.03% radial error", () => {
    const perimeter: number = measureCubicOvalPerimeterBySimpson(2, 2);
    assert.ok(Math.abs(perimeter / (2 * Math.PI) - 1) < 3e-4, `${perimeter}`);
  });

  test("scales linearly with both diameters", () => {
    assert.ok(
      Math.abs(
        measureCubicOvalPerimeterBySimpson(6, 2, 8) -
          2 * measureCubicOvalPerimeterBySimpson(3, 1, 8),
      ) <= 1e-14,
    );
  });

  test("rejects an odd interval count or a nonpositive diameter", () => {
    for (const [breadth, depth, intervals] of [
      [2, 2, 3],
      [2, 2, 0],
      [0, 2, 4],
      [2, -1, 4],
    ])
      assert.throws(
        () => measureCubicOvalPerimeterBySimpson(breadth!, depth!, intervals!),
        /Positive cubic ellipse dimensions and even quadrature count required/,
      );
  });
});
