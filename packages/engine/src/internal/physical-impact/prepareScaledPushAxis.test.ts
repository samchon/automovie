import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareScaledPushAxis } from "./prepareScaledPushAxis";

describe("prepareScaledPushAxis", () => {
  it("scales a deflection and keeps rest and a zeroed result at rest", () => {
    const half = prepareScaledPushAxis(0.5);
    assert.deepEqual([half(10), half(null), prepareScaledPushAxis(0)(10)], [5, null, null]);
  });
});
