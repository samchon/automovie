import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { boneTargetTimes } from "./boneTargetTimes";

describe("boneTargetTimes", () => {
  test("covers a duration with an even 24 Hz grid including both ends", () => {
    const times = boneTargetTimes(0.5);
    assert.equal(times.length, 13);
    assert.equal(times[0], 0);
    assert.equal(times[12], 0.5);
    for (let i = 0; i < times.length; ++i) assert.equal(times[i], (0.5 * i) / 12);
  });

  test("keeps both ends of a duration shorter than one tick", () => {
    assert.deepEqual(boneTargetTimes(0.01), [0, 0.01]);
  });

  test("merges landmarks in order and drops duplicates", () => {
    const times = boneTargetTimes(0.5, [0.03, 0, 0.5, 0.03]);
    assert.equal(times.length, 14);
    assert.deepEqual(times.slice(0, 3), [0, 0.03, 0.5 / 12]);
    assert.equal(times[13], 0.5);
  });
});
