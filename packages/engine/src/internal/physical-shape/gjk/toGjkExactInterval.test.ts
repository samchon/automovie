import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { toGjkExactInterval } from "./toGjkExactInterval";

describe("toGjkExactInterval", () => {
  it("encloses a binary64 value as its own point interval, signed zero kept", () => {
    assert.deepEqual(toGjkExactInterval(0.1), [0.1, 0.1]);
    const [lo, hi] = toGjkExactInterval(-0);
    assert.ok(Object.is(lo, -0) && Object.is(hi, -0));
  });
});
