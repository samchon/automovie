import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureCubicOvalPerimeter } from "./measureCubicOvalPerimeter";
import { solveCubicOvalDiameter } from "./solveCubicOvalDiameter";

describe("solveCubicOvalDiameter", () => {
  test("finds the diameter whose perimeter is the circumference", () => {
    // 64 halvings of [0, 5] leave a bracket below one ulp, and the perimeter
    // moves by less than two per unit diameter.
    const diameter: number = solveCubicOvalDiameter(10, 2);
    const perimeter: number = measureCubicOvalPerimeter(diameter, 2);
    assert.ok(Math.abs(perimeter - 10) <= 1e-12, `${perimeter}`);
  });

  test("rejects a circumference that a collapsed oval already reaches", () => {
    assert.throws(
      () => solveCubicOvalDiameter(4, 2),
      /Incompatible cubic oval circumference and fixed diameter/,
    );
    assert.throws(
      () => solveCubicOvalDiameter(4, 0),
      /Incompatible cubic oval circumference and fixed diameter/,
    );
  });
});
