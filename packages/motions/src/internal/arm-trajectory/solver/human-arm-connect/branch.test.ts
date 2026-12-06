import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { branch } from "./branch";

describe("branch", () => {
  test("walks from a node to the tree's root through its parents", () => {
    const tree = {
      forward: true,
      nodes: [
        { q: [0], parent: -1 },
        { q: [1], parent: 0 },
        { q: [2], parent: 0 },
        { q: [3], parent: 2 },
      ],
    };
    assert.deepStrictEqual(branch(tree, 3), [[3], [2], [0]]);
    assert.deepStrictEqual(branch(tree, 0), [[0]]);
  });
});
