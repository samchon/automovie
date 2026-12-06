import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { createConstructionProfileJoined } from "./createConstructionProfileJoined";

describe("createConstructionProfileJoined", () => {
  test("accepts ends within 32 ulps of their scale", () => {
    createConstructionProfileJoined([0, 1000], [2 ** -47, 1000 * (1 + 2 ** -48)], "outer");
  });

  test("refuses a mismatched end, naming the loop", () => {
    assert.throws(() => createConstructionProfileJoined([0, 1], [2 ** -46, 1], "outer"), /Original loop outer has a mismatched actual boundary query/);
  });
});
