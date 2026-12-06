import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { PHYSICAL_ICP_PLANNER_DEFAULTS } from "./PHYSICAL_ICP_PLANNER_DEFAULTS";
import { preparePhysicalIcpPlannerCompute } from "./preparePhysicalIcpPlannerCompute";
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

describe("preparePhysicalIcpPlannerCompute", () => {
  const transfer = transferPhysicalIcpPlanner(
    { ...PHYSICAL_ICP_PLANNER_DEFAULTS, finalTransfer: 0.2 },
    soles,
    middle,
    "midFeet",
    from,
    to,
  );

  test("is done once the time reaches the duration", () => {
    const compute = preparePhysicalIcpPlannerCompute(transfer);
    assert.equal(compute(0.19, soles).done, false);
    assert.equal(compute(0.2, soles).done, true);
  });

  test("decays the rate linearly past the duration", () => {
    // Done at 0.1 with a 0.2 s decay: 0.05 s later the rate keeps 1 - 0.05 / 0.2.
    const compute = preparePhysicalIcpPlannerCompute({ ...transfer, duration: 0.1, decay: 0.2 });
    const out = compute(0.15, soles);
    assert.ok(Math.abs(out.velocity.x - 0.75) < 1e-12);
    assert.ok(near(out.position, { x: 0.15, z: 0 }));
  });

  test("keeps the rate without a decay", () => {
    const compute = preparePhysicalIcpPlannerCompute({ ...transfer, duration: 0.1, decay: undefined });
    assert.ok(Math.abs(compute(0.15, soles).velocity.x - 1) < 1e-12);
  });
});
