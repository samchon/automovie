import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { zero } from "./zero";

describe("zero", () => {
  test("returns a fresh zero vector on every call", () => {
    const first = zero();
    assert.deepEqual(first, { x: 0, y: 0, z: 0 });
    first.x = 1;
    assert.deepEqual(zero(), { x: 0, y: 0, z: 0 });
  });
});
