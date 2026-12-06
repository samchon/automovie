import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalIcpPlannerToolsAttach } from "./preparePhysicalIcpPlannerToolsAttach";
import { preparePhysicalIcpPlannerToolsDetach } from "./preparePhysicalIcpPlannerToolsDetach";

describe("preparePhysicalIcpPlannerToolsAttach", () => {
  test("reads a world state forward and to the left of a +z frame", () => {
    // Forward +z puts left at +x.
    const attach = preparePhysicalIcpPlannerToolsAttach({ origin: { x: 1, z: 2 }, forward: { x: 0, z: 1 } });
    assert.deepEqual(attach({ position: { x: 4, z: 5 }, velocity: { x: 2, z: 3 } }), {
      position: { x: 3, y: 3 },
      velocity: { x: 3, y: 2 },
    });
  });

  test("is undone by the detach of the same frame", () => {
    const s: number = Math.SQRT1_2;
    const frame = { origin: { x: -1, z: 0.5 }, forward: { x: s, z: s } };
    const attach = preparePhysicalIcpPlannerToolsAttach(frame);
    const detach = preparePhysicalIcpPlannerToolsDetach(frame);
    const state = { position: { x: 0.3, z: -2 }, velocity: { x: -1.5, z: 0.25 } };
    const back = detach(attach(state));
    for (const key of ["position", "velocity"] as const) {
      assert.ok(Math.abs(back[key].x - state[key].x) < 1e-12);
      assert.ok(Math.abs(back[key].z - state[key].z) < 1e-12);
    }
  });
});
