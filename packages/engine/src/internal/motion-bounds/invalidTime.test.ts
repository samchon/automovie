import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { invalidTime } from "./invalidTime";

describe("invalidTime", () => {
  test("refuses a time value as itself", () => {
    const refusal = invalidTime(-0.5);
    assert.equal(refusal.success, false);
    assert.equal(refusal.type, "times");
    assert.equal(refusal.axis, "time");
    assert.equal(refusal.value, -0.5);
  });

  test("refuses an interval by a copy the caller cannot alias", () => {
    const window = { start: 2, end: 1 };
    const refusal = invalidTime(window);
    assert.deepEqual(refusal.value, { start: 2, end: 1 });
    assert.ok(refusal.value !== window);
  });
});
