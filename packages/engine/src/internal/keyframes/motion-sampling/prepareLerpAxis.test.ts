import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareLerpAxis } from "./prepareLerpAxis";

describe("prepareLerpAxis", () => {
  test("interpolates linearly with an unset end read as 0", () => {
    assert.equal(prepareLerpAxis(1, 3)(0.5), 2);
    assert.equal(prepareLerpAxis(2, null)(0.25), 1.5);
    assert.equal(prepareLerpAxis(null, 4)(0.5), 2);
  });

  test("leaves the axis unset when both ends are", () => {
    assert.equal(prepareLerpAxis(null, null)(0.5), null);
  });
});
