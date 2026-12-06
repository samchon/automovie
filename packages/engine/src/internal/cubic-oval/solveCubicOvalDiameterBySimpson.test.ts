import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureCubicOvalPerimeterBySimpson } from "./measureCubicOvalPerimeterBySimpson";
import { solveCubicOvalDiameterBySimpson } from "./solveCubicOvalDiameterBySimpson";

describe("solveCubicOvalDiameterBySimpson", () => {
  test("finds the depth whose Simpson perimeter is the girth", () => {
    const depth: number = solveCubicOvalDiameterBySimpson(400, 120);
    const girth: number = measureCubicOvalPerimeterBySimpson(120, depth);
    assert.ok(Math.abs(girth / 400 - 1) <= 1e-12, `${girth}`);
  });

  test("rejects a girth that the collapsed section already reaches", () => {
    assert.throws(
      () => solveCubicOvalDiameterBySimpson(200, 100),
      /Girth must exceed the collapsed section perimeter/,
    );
  });
});
