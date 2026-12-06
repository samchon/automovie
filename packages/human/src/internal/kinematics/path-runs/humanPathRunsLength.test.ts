import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanPathRunsLength } from "./humanPathRunsLength";

describe("humanPathRunsLength", () => {
  test("sums the polyline's segment lengths", () => {
    // 5 from the 3-4-5 triangle, then 12 straight up.
    assert.equal(humanPathRunsLength([[0, 0, 0], [3, 4, 0], [3, 4, 12]]), 17);
  });

  test("refuses fewer than two centres and a path of no length", () => {
    assert.throws(() => humanPathRunsLength([[0, 0, 0]]), /at least two centres/);
    assert.throws(() => humanPathRunsLength([[0, 0, 0], [0, 0, 0]]), /not positive/);
  });
});
