import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { constant } from "./constant";

describe("constant", () => {
  test("keeps each value and zeroes its station derivatives", () => {
    assert.deepEqual(
      constant({
        extents: [[1, 0.1, 0.01], [2, -0.2, 0], [3, 0, 0.3], [4, 4, 4]],
        shoulders: [[0.1, 1, 1], [0.2, 0, 0], [0.3, -1, 0], [0.4, 0, -1]],
        touch: [[1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1]],
      }),
      {
        extents: [[1, 0, 0], [2, 0, 0], [3, 0, 0], [4, 0, 0]],
        shoulders: [[0.1, 0, 0], [0.2, 0, 0], [0.3, 0, 0], [0.4, 0, 0]],
      },
    );
  });
});
