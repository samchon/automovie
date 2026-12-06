import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { createConstructionProfileGridDeviation } from "./createConstructionProfileGridDeviation";

describe("createConstructionProfileGridDeviation", () => {
  test("measures the distance from the chord's midpoint", () => {
    // The midpoint of (0, 0, 0) and (2, 0, 0) is (1, 0, 0); (1, 3, 4) lies 5 from it.
    assert.equal(createConstructionProfileGridDeviation([1, 3, 4], [0, 0, 0], [2, 0, 0]), 5);
  });

  test("reads zero at the midpoint", () => {
    assert.equal(createConstructionProfileGridDeviation([1, 2, 3], [0, 2, 6], [2, 2, 0]), 0);
  });

  test("halves each end before adding, so huge ends do not overflow", () => {
    assert.equal(createConstructionProfileGridDeviation([Number.MAX_VALUE, 0, 0], [Number.MAX_VALUE, 0, 0], [Number.MAX_VALUE, 0, 0]), 0);
  });
});
