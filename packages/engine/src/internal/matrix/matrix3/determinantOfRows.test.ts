import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { determinantOfRows } from "./determinantOfRows";

describe("determinantOfRows", () => {
  test("expands along the first row", () => {
    // 1·(0 − 24) − 2·(0 − 20) + 3·(0 − 5) = 1.
    assert.equal(
      determinantOfRows([
        [1, 2, 3],
        [0, 1, 4],
        [5, 6, 0],
      ]),
      1,
    );
  });

  test("is zero for dependent rows and negates on a row swap", () => {
    assert.equal(
      determinantOfRows([
        [1, 2, 3],
        [2, 4, 6],
        [0, 1, 1],
      ]),
      0,
    );
    assert.equal(
      determinantOfRows([
        [0, 1, 4],
        [1, 2, 3],
        [5, 6, 0],
      ]),
      -1,
    );
  });
});
