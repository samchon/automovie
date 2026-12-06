import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareInertializeOffset } from "./prepareInertializeOffset";

describe("prepareInertializeOffset", () => {
  test("starts at the offset and its velocity and comes to rest at the decay's end", () => {
    const offset = prepareInertializeOffset(1, 2, 2, true);
    assert.deepEqual(offset(0), { value: 1, velocity: 2, duration: 2 });
    // s = 1: value 9/16 - 1/4; velocity -(4 * 5/16 - 1/4) = -1.
    assert.deepEqual(offset(1), { value: 5 / 16, velocity: -1, duration: 2 });
    assert.deepEqual(offset(2), { value: 0, velocity: 0, duration: 2 });
  });

  test("ends early instead of overshooting a target it already heads to", () => {
    // -5x / v = 1/2.
    assert.deepEqual(prepareInertializeOffset(1, -10, 2)(0.5), { value: 0, velocity: 0, duration: 0.5 });
  });

  test("has nothing to decay when the homing end underflows to the cut", () => {
    assert.deepEqual(prepareInertializeOffset(Number.MIN_VALUE, -1e300, 1)(0), {
      value: 0,
      velocity: 0,
      duration: 0,
    });
  });
});
