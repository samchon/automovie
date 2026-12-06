import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHingedDecay } from "./prepareHingedDecay";

describe("prepareHingedDecay", () => {
  test("decays flexion, abduction and twist each by its own offset and velocity", () => {
    const decay = prepareHingedDecay([1, 0, -2], [2, 0, 0], 2, true);
    assert.deepEqual(decay(0), [1, 0, -2]);
    // At s = 1: flexion 9/16 - 1/4 and twist -10/16 + 1/4.
    assert.deepEqual(decay(1), [5 / 16, 0, -3 / 8]);
    assert.deepEqual(decay(2), [0, 0, 0]);
  });
});
