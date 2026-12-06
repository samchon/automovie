import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareDecay } from "./prepareDecay";

describe("prepareDecay", () => {
  test("decays each axis by its own offset and velocity", () => {
    const decay = prepareDecay({ x: 1, y: 0, z: -2 }, { x: 2, y: 0, z: 0 }, 2, true);
    assert.deepEqual(decay(0), { x: 1, y: 0, z: -2 });
    // At s = 1: x = 9/16 - 1/4 and z = -10/16 + 1/4.
    assert.deepEqual(decay(1), { x: 5 / 16, y: 0, z: -3 / 8 });
    assert.deepEqual(decay(2), { x: 0, y: 0, z: 0 });
  });
});
