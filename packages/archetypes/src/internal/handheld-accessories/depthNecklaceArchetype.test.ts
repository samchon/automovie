import { AutoMovieEngineGeometry } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { depthNecklaceArchetype } from "./depthNecklaceArchetype";

describe("depthNecklaceArchetype", (): void => {
  test("keeps a circle when the length is no more than its circumference", (): void => {
    assert.equal(depthNecklaceArchetype(2 * Math.PI * 0.06, 0.06), 0.06);
    assert.equal(depthNecklaceArchetype(0.2, 0.06), 0.06);
  });

  test("inverts Ramanujan's first perimeter for a deeper ellipse", (): void => {
    for (const [length, b] of [
      [0.6604, 0.06],
      [0.762, 0.055],
      [0.5, 0.07],
    ] satisfies [number, number][]) {
      const a: number = depthNecklaceArchetype(length, b);
      assert.ok(a > b);
      assert.ok(Math.abs(AutoMovieEngineGeometry.ellipsePerimeterRamanujan1(a, b) - length) <= 1e-12);
    }
  });

  test("agrees with Ramanujan's closed form pi(3(a+b) - sqrt((3a+b)(a+3b))) at a 2:1 ellipse", (): void => {
    const [a, b] = [0.1, 0.05];
    const length: number = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
    assert.ok(Math.abs(depthNecklaceArchetype(length, b) - a) <= 1e-12);
  });
});
