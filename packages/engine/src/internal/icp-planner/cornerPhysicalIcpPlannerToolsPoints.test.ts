import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { cornerPhysicalIcpPlannerToolsPoints } from "./cornerPhysicalIcpPlannerToolsPoints";

describe("cornerPhysicalIcpPlannerToolsPoints", () => {
  // omega = ln 2 and one second on each pivot halve every offset backward.
  const input = {
    entries: [{ x: 0, z: 0 }, { x: 4, z: 0 }],
    exits: [{ x: 2, z: 0 }, { x: 9, z: 9 }],
    swings: [1],
    swingSplits: [0.5],
    transfers: [1, 1],
    transferSplits: [0.5, 0.5],
    count: 1,
    omega: Math.log(2),
  };

  test("recurses backward from the next entry pivot", () => {
    // exit = 2 + (4 - 2) / 2 = 3; entry = 0 + (3 - 0) / 2 = 1.5.
    const { entries, exits } = cornerPhysicalIcpPlannerToolsPoints(input);
    assert.ok(Math.abs(exits[0]!.x - 3) < 1e-12 && exits[0]!.z === 0);
    assert.ok(Math.abs(entries[0]!.x - 1.5) < 1e-12 && entries[0]!.z === 0);
  });

  test("skips a step without a swing", () => {
    const { entries, exits } = cornerPhysicalIcpPlannerToolsPoints({ ...input, swings: [undefined] });
    assert.equal(entries[0], undefined);
    assert.equal(exits[0], undefined);
  });
});
