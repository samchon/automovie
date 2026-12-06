import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareFlatLinearTrack } from "./prepareFlatLinearTrack";

describe("prepareFlatLinearTrack", () => {
  test("blends each segment's components by its u", () => {
    // Three keys of two components.
    const read = prepareFlatLinearTrack([0, 0, 10, 20, 10, -20], 2, 2);
    assert.deepEqual(read(0.25, 0), [2.5, 5]);
    assert.deepEqual(read(0.5, 1), [10, 0]);
    assert.deepEqual(read(0, 1), [10, 20]);
  });

  test("weights an overflowing difference of finite opposite ends", () => {
    const max: number = Number.MAX_VALUE;
    const read = prepareFlatLinearTrack([-max, max], 1, 1);
    // The difference overflows; (1 - u) a + u b stays finite.
    assert.deepEqual(read(0.5, 0), [0]);
    assert.deepEqual(read(0.25, 0), [0.75 * -max + 0.25 * max]);
  });
});
