import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { glitchFilterTicks } from "./glitchFilterTicks";

describe("glitchFilterTicks", () => {
  test("keeps the window's duration count × period in updates of dt", () => {
    // 10 updates at 4 ms last 40 ms: 4 updates at 10 ms, 40 at 1 ms.
    assert.equal(glitchFilterTicks(10, 0.004, 0.01), 4);
    assert.equal(glitchFilterTicks(10, 0.004, 0.001), 40);
  });

  test("rounds to the nearest whole count and keeps at least one", () => {
    assert.equal(glitchFilterTicks(3, 0.004, 0.01), 1);
    assert.equal(glitchFilterTicks(1, 0.001, 1), 1);
    assert.equal(glitchFilterTicks(0, 0.004, 0.01), 1);
  });
});
