import type { AutoMovieVector2Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { incircleSolidChart } from "./incircleSolidChart";
import { orientSolidChart } from "./orientSolidChart";

describe("incircleSolidChart", () => {
  test("distinguishes the centre and boundary of a circle at representable scales", () => {
    for (const radius of [8 * Number.MIN_VALUE, 1, Number.MAX_VALUE]) {
      const a: AutoMovieVector2Tuple = [-radius, -radius];
      const b: AutoMovieVector2Tuple = [radius, -radius];
      const c: AutoMovieVector2Tuple = [radius, radius];
      assert.equal(orientSolidChart(a, b, c), 1);
      assert.equal(incircleSolidChart(a, b, c, [0, -0]), 1);
      assert.equal(incircleSolidChart(c, b, a, [0, 0]), -1);
      assert.equal(incircleSolidChart(a, b, c, [-radius, radius]), 0);
    }
  });

  test("moves the fourth corner of a square one representable step inward and outward with exact signs", () => {
    const a: AutoMovieVector2Tuple = [0, 0];
    const b: AutoMovieVector2Tuple = [1, 0];
    const c: AutoMovieVector2Tuple = [1, 1];
    const onCircle: AutoMovieVector2Tuple = [0, 1];
    const outward: AutoMovieVector2Tuple = [0, 1 + Number.EPSILON];
    const inward: AutoMovieVector2Tuple = [0, 1 - Number.EPSILON / 2];
    assert.equal(incircleSolidChart(a, b, c, onCircle), 0);
    assert.ok(incircleSolidChart(a, b, c, outward) < 0);
    assert.ok(incircleSolidChart(a, b, c, inward) > 0);
    // Reversed winding flips both nonzero signs; signed zero stays on the boundary.
    assert.ok(incircleSolidChart(c, b, a, outward) > 0);
    assert.ok(incircleSolidChart(c, b, a, inward) < 0);
    assert.equal(incircleSolidChart(a, b, c, [0, 1 + 0]), 0);
  });
});
