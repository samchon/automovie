import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { overlappingArcs } from "./overlappingArcs";

describe("overlappingArcs", () => {
  test("reads plain overlap, touching ends and a gap", () => {
    assert.equal(overlappingArcs({ from: 10, to: 20 }, { from: 15, to: 30 }), true);
    assert.equal(overlappingArcs({ from: 0, to: 10 }, { from: 10, to: 20 }), true);
    assert.equal(overlappingArcs({ from: 10, to: 20 }, { from: 21, to: 30 }), false);
  });

  test("takes the second arc in the turn nearest the first", () => {
    // 355..365 shifted by -360 is -5..5, inside -10..10.
    assert.equal(overlappingArcs({ from: -10, to: 10 }, { from: 355, to: 365 }), true);
    // 370..380 shifted by -360 is 10..20, clear of 0..5.
    assert.equal(overlappingArcs({ from: 0, to: 5 }, { from: 370, to: 380 }), false);
    assert.equal(overlappingArcs({ from: 715, to: 725 }, { from: -5, to: 5 }), true);
  });
});
