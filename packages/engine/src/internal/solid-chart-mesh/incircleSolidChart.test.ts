import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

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
});
