import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { asVector } from "./asVector";

describe("asVector", () => {
  test("names the first three components x, y and z", () => {
    assert.deepEqual(asVector([1.5, -2, 0.25]), { x: 1.5, y: -2, z: 0.25 });
  });
});
