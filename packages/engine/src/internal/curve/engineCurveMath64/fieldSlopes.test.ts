import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { fieldSlopes } from "./fieldSlopes";

describe("fieldSlopes", () => {
  test("reads each component's slope of a linear field at every knot", () => {
    // Rows at x = 0, 1, 3 of one point moving by (1, 2, -1) per unit x.
    const rows = [[[0, 0, 0]], [[1, 2, -1]], [[3, 6, -3]]];
    assert.deepEqual(fieldSlopes([0, 1, 3], rows), [[[1, 2, -1]], [[1, 2, -1]], [[1, 2, -1]]]);
  });
});
