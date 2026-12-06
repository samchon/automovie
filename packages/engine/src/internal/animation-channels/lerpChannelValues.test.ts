import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { lerpChannelValues } from "./lerpChannelValues";

describe("lerpChannelValues", () => {
  test("blends each channel linearly without touching the inputs", () => {
    const a = [0, 2, -4];
    const b = [10, 2, 4];
    assert.deepEqual(lerpChannelValues(a, b, 0.25), [2.5, 2, -2]);
    assert.deepEqual(a, [0, 2, -4]);
    assert.deepEqual(b, [10, 2, 4]);
  });

  test("blends opposite extremes whose difference overflows by weights", () => {
    const max = Number.MAX_VALUE;
    assert.equal(max - -max, Infinity);
    assert.deepEqual(lerpChannelValues([-max], [max], 0.5), [0]);
    assert.deepEqual(lerpChannelValues([-max], [max], 1), [max]);
  });
});
