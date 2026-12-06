import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareArcsCover } from "./prepareArcsCover";
import { unionArcs } from "./unionArcs";

// The union of [350, 380] on adjacent turns.
const RANGE = unionArcs([{ from: 350, to: 380 }]);

describe("prepareArcsCover", () => {
  test("covers an interval inside one arc on any turn", () => {
    const covers = prepareArcsCover(RANGE);
    assert.equal(covers(355, 365), true);
    assert.equal(covers(715, 718), true);
    assert.equal(covers(25, 30), false);
  });

  test("covers everything for the whole turn", () => {
    assert.equal(prepareArcsCover("all")(0, 1), true);
  });
});
