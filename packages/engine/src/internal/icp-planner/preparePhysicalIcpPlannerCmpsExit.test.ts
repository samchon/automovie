import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalIcpPlannerCmpsExit } from "./preparePhysicalIcpPlannerCmpsExit";

// A 0.2 m by 0.1 m sole centred on its frame origin; forward +x puts left at -z.
const polygon = [{ x: -0.1, y: -0.05 }, { x: 0.1, y: -0.05 }, { x: 0.1, y: 0.05 }, { x: -0.1, y: 0.05 }];
const frame = { origin: { x: 0, z: 0 }, forward: { x: 1, z: 0 } };
const parameters = {
  entryOffset: { x: 0.01, y: 0.02 },
  exitOffset: { x: 0.03, y: 0.01 },
  entryBounds: { min: 0, max: 0.05 },
  exitBounds: { min: -0.04, max: 0.08 },
  stepLengthFactor: 1 / 3,
  safeDistance: 0.01,
  chicken: 0.5,
};
const near = (a: { x: number; z: number }, b: { x: number; z: number }): boolean =>
  Math.abs(a.x - b.x) < 1e-12 && Math.abs(a.z - b.z) < 1e-12;

describe("preparePhysicalIcpPlannerCmpsExit", () => {
  test("reads the exit pivot from the upcoming landing in the sole frame", () => {
    const exit = preparePhysicalIcpPlannerCmpsExit({ side: "right", frame, polygon }, parameters);
    // A landing behind: -0.3 / 3 + 0.03 = -0.07 clamps to -0.04.
    assert.ok(near(exit({ x: -0.3, z: 0 }), { x: -0.04, z: -0.01 }));
  });
});
