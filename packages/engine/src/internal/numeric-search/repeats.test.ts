import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { repeats } from "./repeats";

describe("repeats", () => {
  test("looks only before the given place", () => {
    const values: number[] = [3, 1, 4, 1, 5];
    assert.equal(repeats(values, 1, 3), true);
    assert.equal(repeats(values, 1, 1), false);
    assert.equal(repeats(values, 5, 4), false);
    assert.equal(repeats(values, 3, 0), false);
  });

  test("compares by strict equality, so signed zeros repeat each other", () => {
    assert.equal(repeats([-0], 0, 1), true);
    assert.equal(repeats([0.1 + 0.2], 0.3, 1), false);
  });
});
