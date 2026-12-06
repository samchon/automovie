import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalIcpPlannerToolsDetach } from "./preparePhysicalIcpPlannerToolsDetach";
import { standingPhysicalIcpPlanner } from "./standingPhysicalIcpPlanner";

// Feet 0.2 m by 0.1 m, facing +x, so left of the walk is -z.
const leftFrame = { origin: { x: 0, z: -0.1 }, forward: { x: 1, z: 0 } };
const rightFrame = { origin: { x: 0.3, z: 0.1 }, forward: { x: 1, z: 0 } };
const parameters = {
  entryOffset: { x: 0, y: 0 },
  exitOffset: { x: 0.025, y: 0 },
  entryBounds: { min: 0, max: 0.03 },
  exitBounds: { min: -0.04, max: 0.08 },
  stepLengthFactor: 1 / 3,
  safeDistance: 0.01,
  chicken: 0.5,
  swing: 0.6,
  swingSplit: 0.5,
  transfer: 0.25,
  finalTransfer: 0.25,
  transferSplit: 0.5,
  maximumSplineDuration: 0.2,
  minimumTimeOnExit: 0,
  velocityDecay: undefined,
};
const near = (a: { x: number; z: number }, b: { x: number; z: number }): boolean =>
  Math.abs(a.x - b.x) < 1e-12 && Math.abs(a.z - b.z) < 1e-12;

describe("standingPhysicalIcpPlanner", () => {
  const soles = { left: leftFrame, right: { ...rightFrame, origin: { x: 0, z: 0.1 } } };
  const from = { position: { x: 0.02, z: 0.01 }, velocity: { x: 0.1, z: 0 } };
  const to = { position: { x: 0, z: 0 }, velocity: { x: 0, z: 0 } };
  const plan = standingPhysicalIcpPlanner({ soles, from, to, parameters });

  test("transfers over the final transfer between the mid-feet frames", () => {
    assert.equal(plan.duration, 0.25);
    assert.equal(plan.initial.frame, "midFeet");
    assert.equal(plan.final.frame, "midFeet");
    // The feet straddle the origin facing +x.
    assert.ok(near(plan.fallback.origin, { x: 0, z: 0 }) && near(plan.fallback.forward, { x: 1, z: 0 }));
  });

  test("attaches both ends to that frame", () => {
    const start = preparePhysicalIcpPlannerToolsDetach(plan.fallback)(plan.initial.state);
    assert.ok(near(start.position, from.position) && near(start.velocity, from.velocity));
  });
});
