import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieCubicOval64 } from "@automovie/interface";

import { measureCubicOvalPerimeterBySimpson } from "./measureCubicOvalPerimeterBySimpson";
import { solveCubicOvalAxesBySimpson } from "./solveCubicOvalAxesBySimpson";

describe("solveCubicOvalAxesBySimpson", () => {
  test("keeps the ratio and reproduces the girth", () => {
    const axes: IAutoMovieCubicOval64.IAxesBySimpsonResult =
      solveCubicOvalAxesBySimpson(500, 2);
    assert.ok(Math.abs(axes.breadthMm / axes.depthMm - 2) <= 1e-15);
    const girth: number = measureCubicOvalPerimeterBySimpson(
      axes.breadthMm,
      axes.depthMm,
    );
    assert.ok(Math.abs(girth / 500 - 1) <= 1e-14, `${girth}`);
  });

  test("returns equal axes by default", () => {
    const axes: IAutoMovieCubicOval64.IAxesBySimpsonResult =
      solveCubicOvalAxesBySimpson(100);
    assert.equal(axes.breadthMm, axes.depthMm);
  });

  test("rejects a nonpositive girth or ratio", () => {
    assert.throws(
      () => solveCubicOvalAxesBySimpson(0),
      /Positive girth and independent breadth\/depth required/,
    );
    assert.throws(
      () => solveCubicOvalAxesBySimpson(100, 0),
      /Positive girth and independent breadth\/depth required/,
    );
  });

  test("rejects diameters that underflow to zero", () => {
    assert.throws(
      () => solveCubicOvalAxesBySimpson(Number.MIN_VALUE, 1e300),
      RangeError,
    );
  });
});
