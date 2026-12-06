import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { addBernsteinVector } from "./addBernsteinVector";

describe("addBernsteinVector", () => {
  test("elevates a constant to a line before adding a scaled line", () => {
    // (1, 1, 1) + (1/2)(2t, 0, 0) = (1 + t, 1, 1).
    assert.deepEqual(
      addBernsteinVector([[1, 1, 1]], [[0, 0, 0], [2, 0, 0]], 0.5),
      [[1, 1, 1], [2, 1, 1]],
    );
  });
});
