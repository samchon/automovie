import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { PHYSICAL_ICP_PLANNER_DEFAULTS } from "./PHYSICAL_ICP_PLANNER_DEFAULTS";
import { preparePhysicalIcpPlannerTransfer } from "./preparePhysicalIcpPlannerTransfer";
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

describe("preparePhysicalIcpPlannerTransfer", () => {
  const plan = transferPhysicalIcpPlanner(
    { ...PHYSICAL_ICP_PLANNER_DEFAULTS, finalTransfer: 0.2 },
    soles,
    middle,
    "right",
    from,
    to,
  );
  const read = preparePhysicalIcpPlannerTransfer(plan);

  test("runs the cubic between its ends", () => {
    assert.ok(near(read(0, soles).position, from.position));
    assert.ok(near(read(0.1, soles).position, { x: 0.1, z: 0 }));
    assert.ok(near(read(0.2, soles).position, to.position));
  });

  test("carries both ends with moved feet", () => {
    const shift = (f: typeof middle) => ({ origin: { x: f.origin.x + 1, z: f.origin.z }, forward: f.forward });
    const moved = { left: shift(soles.left), right: shift(soles.right) };
    assert.ok(near(read(0, moved).position, { x: 1, z: 0 }));
    assert.ok(near(read(0.2, moved).position, { x: 1.2, z: 0 }));
  });
});
