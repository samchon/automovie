import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { measureCrabWalkCycleCount } from "./measureCrabWalkCycleCount";

describe("measureCrabWalkCycleCount", () => {
  test("counts the cycles over the floor distance, ignoring height", () => {
    // 0.6 by 0.8 m is 1 m along the floor: three 0.36 m strides of a 2 m body.
    assert.equal(measureCrabWalkCycleCount({ x: 0.6, y: 0, z: 0.8 }, 2), 3);
    assert.equal(measureCrabWalkCycleCount({ x: 0.6, y: 5, z: 0.8 }, 2), 3);
    assert.equal(measureCrabWalkCycleCount({ x: 0, y: 0, z: 0 }, 2), 1);
  });
});
