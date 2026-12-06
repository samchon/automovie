import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { pointConstructionViews } from "./pointConstructionViews";

describe("pointConstructionViews", () => {
  test("reads a metre point as a millimetre tuple", () => {
    assert.deepEqual(pointConstructionViews({ x: 1, y: -0.5, z: 0.002 }), [1000, -500, 2]);
  });
});
