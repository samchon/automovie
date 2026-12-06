import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createPhysicalIcpController } from "./createPhysicalIcpController";

describe("createPhysicalIcpController", () => {
  test("starts with no feedback, no integral and rate limits on", () => {
    const s = createPhysicalIcpController();
    assert.deepEqual(s.copDelta, { x: 0, y: 0 });
    assert.deepEqual(s.cmpDelta, { x: 0, y: 0 });
    assert.deepEqual(s.integrator.integral, { x: 0, y: 0 });
    assert.equal(s.ignoreRateLimit, false);
    assert.equal(s.failures, 0);
  });

  test("shares no record between controllers", () => {
    const a = createPhysicalIcpController();
    const b = createPhysicalIcpController();
    a.copDelta.x = 1;
    assert.equal(b.copDelta.x, 0);
  });
});
