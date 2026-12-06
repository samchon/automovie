import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createDisjointSet } from "./createDisjointSet";
import { findDisjointSet } from "./findDisjointSet";
import { joinDisjointSet } from "./joinDisjointSet";

describe("joinDisjointSet", () => {
  test("merges two sets under the second element's root", () => {
    const parent: number[] = createDisjointSet(5);
    joinDisjointSet(parent, 0, 1);
    joinDisjointSet(parent, 3, 4);
    joinDisjointSet(parent, 1, 4);
    const roots: number[] = [0, 1, 2, 3, 4].map((at: number) => findDisjointSet(parent, at));
    assert.deepEqual(roots, [4, 4, 2, 4, 4]);
  });

  test("leaves a set unchanged when both elements already share it", () => {
    const parent: number[] = createDisjointSet(2);
    joinDisjointSet(parent, 0, 1);
    joinDisjointSet(parent, 1, 0);
    assert.deepEqual(parent, [1, 1]);
  });
});
