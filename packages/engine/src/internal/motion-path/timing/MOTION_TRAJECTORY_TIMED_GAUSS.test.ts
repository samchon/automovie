import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { MOTION_TRAJECTORY_TIMED_GAUSS } from "./MOTION_TRAJECTORY_TIMED_GAUSS";

describe("MOTION_TRAJECTORY_TIMED_GAUSS", () => {
  test("integrates every monomial through degree 9 exactly on [-1, 1]", () => {
    assert.equal(MOTION_TRAJECTORY_TIMED_GAUSS.length, 5);
    for (let power = 0; power <= 9; ++power) {
      const sum = MOTION_TRAJECTORY_TIMED_GAUSS.reduce((total, [x, w]) => total + w * x ** power, 0);
      assert.ok(nclose(sum, power % 2 === 0 ? 2 / (power + 1) : 0, 1e-14), `x^${power}: ${sum}`);
    }
  });
});
