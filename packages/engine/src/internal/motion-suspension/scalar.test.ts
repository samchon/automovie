import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { scalar } from "./scalar";

describe("scalar", () => {
  test("carries the value and rate on x with zero y and z", () => {
    assert.deepEqual(scalar(2, -3), { value: { x: 2, y: 0, z: 0 }, rate: { x: -3, y: 0, z: 0 } });
  });
});
