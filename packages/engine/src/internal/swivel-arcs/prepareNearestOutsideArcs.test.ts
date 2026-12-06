import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareNearestOutsideArcs } from "./prepareNearestOutsideArcs";
import { unionArcs } from "./unionArcs";

// The union of [350, 380] on adjacent turns.
const RANGE = unionArcs([{ from: 350, to: 380 }]);

describe("prepareNearestOutsideArcs", () => {
  test("moves a swivel inside an arc to its nearer end and keeps one outside", () => {
    const nearest = prepareNearestOutsideArcs(RANGE);
    assert.equal(nearest(0), -10);
    assert.equal(nearest(15), 20);
    assert.equal(nearest(100), 100);
  });

  test("has no outside point for the whole turn", () => {
    assert.equal(prepareNearestOutsideArcs("all")(5), null);
  });
});
