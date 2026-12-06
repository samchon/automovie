import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { measureCrabWalkRoute } from "./measureCrabWalkRoute";

describe("measureCrabWalkRoute", () => {
  test("measures the floor distance and the strides of 0.18 statures that cover it", () => {
    assert.deepEqual(measureCrabWalkRoute({ x: -0.6, y: 0.3, z: 0.8 }, 2), {
      distance: 1,
      cycles: 3,
    });
    assert.deepEqual(measureCrabWalkRoute({ x: 0, y: 0, z: 0 }, 1.75), {
      distance: 0,
      cycles: 1,
    });
  });
});
