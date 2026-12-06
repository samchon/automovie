import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { curve } from "./curve";

describe("curve", () => {
  test("indexes a closed polyline by cumulative arc length, closing edge included", () => {
    assert.deepEqual(
      curve([
        [0, 0, 0],
        [4, 0, 0],
        [4, 2, 0],
        [0, 2, 0],
      ]),
      {
        points: [
          [0, 0, 0],
          [4, 0, 0],
          [4, 2, 0],
          [0, 2, 0],
        ],
        cumulative: [0, 4, 6, 10, 12],
        length: 12,
      },
    );
  });

  test("measures a single point as a zero-length loop", () => {
    assert.deepEqual(curve([[1, 2, 3]]), { points: [[1, 2, 3]], cumulative: [0, 0], length: 0 });
  });
});
