import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ruleMask } from "./ruleMask";

describe("ruleMask", () => {
  test("gives the Catmull-Clark smooth mask (n - 2) / n, 1 / n^2, 1 / n^2", () => {
    assert.deepEqual(ruleMask([0, 0, 0, 0], 4, 0), { vertex: 0.5, edges: [1 / 16, 1 / 16, 1 / 16, 1 / 16], faces: [1 / 16, 1 / 16, 1 / 16, 1 / 16] });
    // A dart (one sharp edge) keeps the smooth rule.
    assert.deepEqual(ruleMask([0, 3, 0], 3, 1).vertex, 1 / 3);
  });

  test("gives the crease mask 3/4 with 1/8 on each sharp edge and the corner mask 1", () => {
    assert.deepEqual(ruleMask([2, 0, 5, 0], 4, 2), { vertex: 0.75, edges: [0.125, 0, 0.125, 0], faces: [0, 0, 0, 0] });
    assert.deepEqual(ruleMask([1, 1, 1], 3, 3), { vertex: 1, edges: [0, 0, 0], faces: [0, 0, 0] });
  });
});
