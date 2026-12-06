import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { weightConstructionSplitBand } from "./weightConstructionSplitBand";

describe("weightConstructionSplitBand", () => {
  const crease = { start: 1, end: 2, transition: 0.5 };

  test("reads zero without a crease", () => {
    assert.equal(weightConstructionSplitBand(1.5, undefined), 0);
  });

  test("reads one inside the window, its ends included", () => {
    assert.equal(weightConstructionSplitBand(1, crease), 1);
    assert.equal(weightConstructionSplitBand(1.5, crease), 1);
    assert.equal(weightConstructionSplitBand(2, crease), 1);
  });

  test("blends to zero across the transition on both sides", () => {
    // Half the transition from either end: 1 - t^3 (10 - 15 t + 6 t^2) at t = 1/2.
    assert.equal(weightConstructionSplitBand(2.25, crease), 0.5);
    assert.equal(weightConstructionSplitBand(0.75, crease), 0.5);
  });

  test("reads zero from the transition's end on", () => {
    assert.equal(weightConstructionSplitBand(2.5, crease), 0);
    assert.equal(weightConstructionSplitBand(4, crease), 0);
  });

  test("reads the clock modulo a full turn", () => {
    assert.equal(weightConstructionSplitBand(1.5 + 2 * Math.PI, crease), 1);
    assert.equal(weightConstructionSplitBand(1.5 - 2 * Math.PI, crease), 1);
  });
});
