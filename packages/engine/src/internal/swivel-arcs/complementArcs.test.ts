import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { complementArcs } from "./complementArcs";
import { unionArcs } from "./unionArcs";

describe("complementArcs", () => {
  test("returns the gaps of the turn between the union's arcs", () => {
    assert.deepEqual(complementArcs(unionArcs([{ from: 350, to: 380 }])), [{ from: 20, to: 350 }]);
    assert.deepEqual(complementArcs([{ from: 100, to: 200 }]), [{ from: 200, to: 460 }]);
  });

  test("returns the whole turn for no arcs and nothing for the whole turn", () => {
    assert.deepEqual(complementArcs([]), [{ from: 0, to: 360 }]);
    assert.deepEqual(complementArcs("all"), []);
  });
});
