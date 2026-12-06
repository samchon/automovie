import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareRamp } from "./prepareRamp";

describe("prepareRamp", () => {
  test("rises by smoothstep between its seconds and holds outside", () => {
    assert.deepEqual([1, 2, 2.5, 3, 4, 5].map(prepareRamp(2, 4)), [0, 0, 5 / 32, 0.5, 1, 1]);
  });

  test("steps to one at an empty or reversed window's end", () => {
    assert.deepEqual([1.99, 2, 3].map(prepareRamp(2, 2)), [0, 1, 1]);
    assert.deepEqual([2.5, 3, 4].map(prepareRamp(4, 3)), [0, 1, 1]);
  });
});
