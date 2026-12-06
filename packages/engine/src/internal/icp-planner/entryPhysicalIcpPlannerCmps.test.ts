import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { entryPhysicalIcpPlannerCmps } from "./entryPhysicalIcpPlannerCmps";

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

describe("entryPhysicalIcpPlannerCmps", () => {
  test("reads the entry pivot with the inside offset toward the other foot", () => {
    assert.ok(near(entryPhysicalIcpPlannerCmps({ side: "right", frame, polygon }, parameters), { x: 0.01, z: -0.02 }));
  });

  test("clamps the forward offset to the entry bounds", () => {
    const p = entryPhysicalIcpPlannerCmps({ side: "right", frame, polygon }, { ...parameters, entryOffset: { x: 0.3, y: 0 } });
    assert.ok(near(p, { x: 0.05, z: 0 }));
  });
});
