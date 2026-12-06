import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createDisjointSet } from "./createDisjointSet";

describe("createDisjointSet", () => {
  test("starts every element as its own root", () => {
    assert.deepEqual(createDisjointSet(4), [0, 1, 2, 3]);
    assert.deepEqual(createDisjointSet(0), []);
  });
});
