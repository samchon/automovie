import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { slopes } from "./slopes";

describe("slopes", () => {
  test("reads the exact slope of a line at every knot", () => {
    assert.deepEqual(slopes([0, 1, 3], [1, 3, 7]), [2, 2, 2]);
  });

  test("flattens a local extremum", () => {
    assert.equal(slopes([0, 1, 2], [0, 1, 0])[1], 0);
  });
});
