import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { ascending } from "./ascending";

describe("ascending", () => {
  test("sorts times numerically and drops repeats", () => {
    assert.deepEqual(ascending([2, 10, 1, 2, 10, 0.5]), [0.5, 1, 2, 10]);
    assert.deepEqual(ascending([]), []);
  });

  test("leaves its input untouched", () => {
    const times = [3, 1, 2];
    ascending(times);
    assert.deepEqual(times, [3, 1, 2]);
  });
});
