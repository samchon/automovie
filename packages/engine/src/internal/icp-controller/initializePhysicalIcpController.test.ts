import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { initializePhysicalIcpController } from "./initializePhysicalIcpController";

describe("initializePhysicalIcpController", () => {
  const state = {
    copDelta: { x: 0.1, y: -0.2 },
    cmpDelta: { x: 0.3, y: 0 },
    integrator: { stuck: true, integral: { x: 0.01, y: 0.02 } },
    ignoreRateLimit: false,
    failures: 3,
  };

  test("lifts the rate limit for one update and keeps the feedback and failures", () => {
    const s = initializePhysicalIcpController(state);
    assert.equal(s.ignoreRateLimit, true);
    assert.equal(s.failures, 3);
    assert.deepEqual(s.copDelta, state.copDelta);
    assert.deepEqual(s.cmpDelta, state.cmpDelta);
    assert.notEqual(s.copDelta, state.copDelta);
  });

  test("clears the integrator's stuck flag and keeps its integral", () => {
    const s = initializePhysicalIcpController(state);
    assert.equal(s.integrator.stuck, false);
    assert.deepEqual(s.integrator.integral, { x: 0.01, y: 0.02 });
  });
});
