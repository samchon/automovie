import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareClampAxis } from "./prepareClampAxis";

describe("prepareClampAxis", () => {
  test("clamps into the allowed interval and keeps null", () => {
    const clamp = prepareClampAxis({ min: -10, max: 30 });
    assert.deepEqual([-20, -10, 5, 30, 45].map(clamp), [-10, -10, 5, 30, 30]);
    assert.equal(clamp(null), null);
  });

  test("holds an immobile axis at 0", () => {
    const clamp = prepareClampAxis(null);
    assert.equal(clamp(25), 0);
    assert.equal(clamp(null), null);
  });
});
