import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";

import { VariationSeries } from "./VariationSeries";

describe("executable variation series", () => {
  /**
   * The variation series' spread measures: the population standard deviation
   * `sqrt(mean((v - mean)^2))` and the root mean square distance of points from
   * their mean.
   *
   * Scenarios:
   *
   * 1. 2, 4, 4, 4, 5, 5, 7, 9 have the textbook deviation 2.
   * 2. The corners of a 2 m square lie `sqrt(2)` m from its centre.
   */
  test("The variation series' spread measures: the population standard deviation `sqrt(mean((v - mean)^2))` and the root mean square distance of points from their mean", () => {
    assert.ok(nclose(VariationSeries.deviation([2, 4, 4, 4, 5, 5, 7, 9]), 2, 1e-12) &&
        nclose(
          VariationSeries.dispersion([
            { x: 1, y: 1, z: 3 },
            { x: -1, y: 1, z: 3 },
            { x: 1, y: -1, z: 3 },
            { x: -1, y: -1, z: 3 },
          ]),
          Math.SQRT2,
          1e-12,
        ), "the deviation and the dispersion");
  });
});
