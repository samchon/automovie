import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { clampUnit } from "./clampUnit";

describe("clampUnit", () => {
  test("clamps to [-1, 1] and keeps values inside", () => {
    assert.deepEqual([-3, -1, -0.25, 0, 0.75, 1, 2].map(clampUnit), [-1, -1, -0.25, 0, 0.75, 1, 1]);
  });
});
