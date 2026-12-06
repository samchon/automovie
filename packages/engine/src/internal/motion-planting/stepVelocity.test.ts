import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { stepVelocity } from "./stepVelocity";

describe("stepVelocity", () => {
  test("divides the step's displacement by its duration", () => {
    assert.deepEqual(stepVelocity({ x: 1, y: 2, z: 3 }, { x: 2, y: 0, z: 3.5 }, 0.5), { x: 2, y: -4, z: 1 });
  });
});
