import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { PHYSICAL_ICP_PLANNER_DEFAULTS } from "./PHYSICAL_ICP_PLANNER_DEFAULTS";
import { preparePhysicalIcpPlannerToolsDetach } from "./preparePhysicalIcpPlannerToolsDetach";
import { transferPhysicalIcpPlanner } from "./transferPhysicalIcpPlanner";

const soles = {
  left: { origin: { x: 0, z: -0.1 }, forward: { x: 1, z: 0 } },
  right: { origin: { x: 0, z: 0.1 }, forward: { x: 1, z: 0 } },
};
const middle = { origin: { x: 0, z: 0 }, forward: { x: 1, z: 0 } };
const near = (a: { x: number; z: number }, b: { x: number; z: number }): boolean =>
  Math.abs(a.x - b.x) < 1e-12 && Math.abs(a.z - b.z) < 1e-12;
// A capture point moving at 1 m/s along x over 0.2 s, so the cubic is linear.
const from = { position: { x: 0, z: 0 }, velocity: { x: 1, z: 0 } };
const to = { position: { x: 0.2, z: 0 }, velocity: { x: 1, z: 0 } };

describe("transferPhysicalIcpPlanner", () => {
  const p = { ...PHYSICAL_ICP_PLANNER_DEFAULTS, finalTransfer: 0.2, velocityDecay: 0.1 };

  test("lasts the final transfer and keeps the decay", () => {
    const plan = transferPhysicalIcpPlanner(p, soles, middle, "left", from, to);
    assert.equal(plan.kind, "transfer");
    assert.equal(plan.duration, 0.2);
    assert.equal(plan.cubicDuration, 0.2);
    assert.equal(plan.decay, 0.1);
    assert.equal(plan.final.frame, "midFeet");
    assert.equal(plan.fallback, middle);
  });

  test("attaches the start to its frame and the end to the mid-feet frame", () => {
    const plan = transferPhysicalIcpPlanner(p, soles, middle, "left", from, to);
    const start = preparePhysicalIcpPlannerToolsDetach(soles.left)(plan.initial.state);
    const end = preparePhysicalIcpPlannerToolsDetach(middle)(plan.final.state);
    assert.ok(near(start.position, from.position) && near(start.velocity, from.velocity));
    assert.ok(near(end.position, to.position) && near(end.velocity, to.velocity));
  });
});
