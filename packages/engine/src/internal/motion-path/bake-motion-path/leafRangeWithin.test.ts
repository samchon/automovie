import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { FILM_REFINEMENT } from "../../film-tolerance/FILM_REFINEMENT";
import { leafRangeWithin } from "./leafRangeWithin";
import { prepareCubic } from "./prepareCubic";

describe("leafRangeWithin", () => {
  const line = prepareCubic({ x: [0, 10, 0, 0], y: [0, 0, 0, 0], z: [0, 0, 0, 0] });

  test("admits an evenly run line over any range with its own length", () => {
    assert.equal(leafRangeWithin(line, 0, 1, 10), true);
  });

  test("refuses a length off by more than the refinement", () => {
    assert.equal(leafRangeWithin(line, 0, 1, 10 + 2 * FILM_REFINEMENT), false);
  });

  test("refuses a long range of a strongly uneven cubic and admits a short one", () => {
    // x = 10 u^3 runs from rest, so the Hermite share misses its quarters over [0, 1].
    const uneven = prepareCubic({ x: [0, 0.01, 0, 10], y: [0, 0, 0, 0], z: [0, 0, 0, 0] });
    assert.equal(leafRangeWithin(uneven, 0, 1, uneven.length(0, 1)), false);
    assert.equal(leafRangeWithin(uneven, 0.5, 0.51, uneven.length(0.5, 0.51)), true);
  });
});
