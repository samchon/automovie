import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { countCrabWalkCycles } from "./countCrabWalkCycles";

describe("countCrabWalkCycles", () => {
  // A cycle covers 0.18 statures; a 2 m body strides 0.36 m.
  test("takes the least whole number of strides that covers the distance", () => {
    assert.equal(countCrabWalkCycles(0.36, 2), 1);
    assert.equal(countCrabWalkCycles(0.37, 2), 2);
    assert.equal(countCrabWalkCycles(1.08, 2), 3);
    assert.equal(countCrabWalkCycles(1.09, 2), 4);
  });

  test("takes one cycle for no distance", () => {
    assert.equal(countCrabWalkCycles(0, 1.75), 1);
  });
});
