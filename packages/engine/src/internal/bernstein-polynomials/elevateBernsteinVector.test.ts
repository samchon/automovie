import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { elevateBernsteinVector } from "./elevateBernsteinVector";

describe("elevateBernsteinVector", () => {
  test("elevates every coordinate of a line to one quadratic", () => {
    assert.deepEqual(
      elevateBernsteinVector([[0, 0, 0], [2, 4, 6]], 2),
      [[0, 0, 0], [1, 2, 3], [2, 4, 6]],
    );
  });
});
