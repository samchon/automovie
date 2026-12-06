import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalIcpPlannerCmpsConstrain } from "./preparePhysicalIcpPlannerCmpsConstrain";

// A clockwise 0.2 m by 0.1 m sole centred on its origin.
const polygon = [{ x: -0.1, y: 0.05 }, { x: 0.1, y: 0.05 }, { x: 0.1, y: -0.05 }, { x: -0.1, y: -0.05 }];
const parameters = {
  entryOffset: { x: 0.01, y: 0.02 },
  exitOffset: { x: 0.03, y: 0.01 },
  entryBounds: { min: 0, max: 0.05 },
  exitBounds: { min: -0.04, max: 0.08 },
  stepLengthFactor: 1 / 3,
  safeDistance: 0.01,
  chicken: 0.5,
};

describe("preparePhysicalIcpPlannerCmpsConstrain", () => {
  const constrain = preparePhysicalIcpPlannerCmpsConstrain(polygon, parameters);
  const bounds = { min: -0.04, max: 0.08 };

  test("adds the step-length share and the offset to the centroid", () => {
    // forward = 0.06 / 3 + 0.03 = 0.05.
    const p = constrain({ x: 0.06, y: 0 }, { x: 0.03, y: 0.01 }, bounds);
    assert.ok(Math.abs(p.x - 0.05) < 1e-12 && Math.abs(p.y - 0.01) < 1e-12);
  });

  test("clamps the forward offset to its bounds", () => {
    assert.ok(Math.abs(constrain({ x: 3, y: 0 }, { x: 0, y: 0 }, bounds).x - 0.08) < 1e-12);
    assert.ok(Math.abs(constrain({ x: -3, y: 0 }, { x: 0, y: 0 }, bounds).x + 0.04) < 1e-12);
  });

  test("projects onto the sole shrunk by the safe distance", () => {
    // The shrunk sole spans |y| <= 0.04.
    const p = constrain({ x: 0, y: 0 }, { x: 0, y: 0.2 }, bounds);
    assert.ok(Math.abs(p.x) < 1e-12 && Math.abs(p.y - 0.04) < 1e-12);
  });
});
