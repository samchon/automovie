import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { normalise } from "./normalise";

describe("normalise", () => {
  test("scales to unit Euclidean length in any dimension", () => {
    assert.deepEqual(normalise([3, 4]), [0.6, 0.8]);
    assert.deepEqual(normalise([0, 0, 2, 0, 0]), [0, 0, 1, 0, 0]);
    assert.deepEqual(normalise([-1, 1, -1, 1]), [-0.5, 0.5, -0.5, 0.5]);
  });
});
