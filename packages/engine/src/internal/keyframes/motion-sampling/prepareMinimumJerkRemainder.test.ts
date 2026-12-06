import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMinimumJerkRemainder } from "./prepareMinimumJerkRemainder";

describe("prepareMinimumJerkRemainder", () => {
  test("is the quintic share divided by u^3: 10 - 15u + 6u^2", () => {
    const remainder = prepareMinimumJerkRemainder();
    assert.equal(remainder(0), 10);
    assert.equal(remainder(1), 1);
    // u^3 r(u) = s(1/2) = 1/2.
    assert.equal(0.125 * remainder(0.5), 0.5);
  });
});
