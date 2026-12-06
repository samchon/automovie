import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { clip } from "./clip";

describe("clip", () => {
  test("keeps the half-plane normal . p <= constant, inserting each crossing once", () => {
    assert.deepEqual(clip([[0, 0], [2, 0], [2, 2], [0, 2]], [1, 0], 1), [[0, 0], [1, 0], [1, 2], [0, 2]]);
  });

  test("keeps vertices on the line without inserting crossings and empties an outside polygon", () => {
    assert.deepEqual(clip([[0, 0], [1, 0], [1, 1]], [1, 0], 1), [[0, 0], [1, 0], [1, 1]]);
    assert.deepEqual(clip([[2, 0], [3, 0], [3, 1]], [1, 0], 1), []);
  });

  test("refuses signed distances that overflow", () => {
    assert.throws(() => clip([[Number.MAX_VALUE, 0], [0, 0], [0, 1]], [2, 0], 0), /finite arithmetic/);
  });
});
