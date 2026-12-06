import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createPhysicalIcpController } from "./createPhysicalIcpController";
import { preparePhysicalIcpControllerUpdate } from "./preparePhysicalIcpControllerUpdate";

describe("preparePhysicalIcpControllerUpdate", () => {
  const update = preparePhysicalIcpControllerUpdate({ dt: 0.003 });
  // Clockwise, as the IHMC routines take their polygons.
  const support = [{ x: -0.1, y: 0.1 }, { x: 0.1, y: 0.1 }, { x: 0.1, y: -0.1 }, { x: -0.1, y: -0.1 }];
  const at = { x: 0.02, y: -0.01 };
  const input = {
    state: createPhysicalIcpController(),
    support,
    desired: at,
    desiredVelocity: { x: 0, y: 0 },
    capture: at,
    center: at,
    omega: 3,
  };
  const near = (a: { x: number; y: number }, b: { x: number; y: number }): boolean =>
    Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9;

  test("keeps the pivots on a capture point that tracks its plan at rest", () => {
    // A zero error gives the program no feedback direction: it reports no
    // solution and counts a failure, and the pivots stay on the perfect one.
    const out = update(input);
    assert.equal(out.converged, false);
    assert.ok(near(out.cop, at));
    assert.ok(near(out.cmp, at));
    assert.equal(out.state.failures, 1);
  });

  test("leads a moving plan's pivot by the rate over omega", () => {
    // The perfect pivot is xi_d - xi_d' / omega.
    const out = update({ ...input, desiredVelocity: { x: 0.03, y: 0 } });
    assert.ok(near(out.cop, { x: 0.01, y: -0.01 }));
  });

  test("puts the pivot on the capture point for a pendulum at rest", () => {
    const out = update({ ...input, omega: 0, capture: { x: 0.05, y: 0.04 } });
    assert.deepEqual(out.cmp, { x: 0.05, y: 0.04 });
  });

  test("restores the rate limit after an initialized update", () => {
    const out = update({ ...input, state: { ...input.state, ignoreRateLimit: true } });
    assert.equal(out.state.ignoreRateLimit, false);
  });
});
