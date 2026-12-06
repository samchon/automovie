import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { physicalBalanceSubmitted } from "./physicalBalanceSubmitted";

describe("physicalBalanceSubmitted", () => {
  test("adds a task's quadratic and linear terms entrywise", () => {
    assert.deepEqual(
      physicalBalanceSubmitted(
        { quadratic: [[1, 2], [3, 4]], linear: [5, 6] },
        { quadratic: [[10, 20], [30, 40]], linear: [-5, 1] },
      ),
      { quadratic: [[11, 22], [33, 44]], linear: [0, 7] },
    );
  });
});
