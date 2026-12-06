import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { vertexPairs } from "./vertexPairs";

describe("vertexPairs", () => {
  test("lists each unordered pair once in nested-loop order", () => {
    assert.deepEqual(vertexPairs(4), [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]]);
    assert.equal(vertexPairs(9).length, (9 * 8) / 2);
  });

  test("pairs the sole point of a singleton with itself", () => {
    assert.deepEqual(vertexPairs(1), [[0, 0]]);
  });
});
