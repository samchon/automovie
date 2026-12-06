import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalIcpPlannerCmpsPivots } from "./preparePhysicalIcpPlannerCmpsPivots";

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

describe("preparePhysicalIcpPlannerCmpsPivots", () => {
  test("puts the entry pivot at the centroid plus the inside offset", () => {
    // Left negates the inside y: local (0.01, -0.02) is world (0.01, 0.02).
    assert.ok(near(preparePhysicalIcpPlannerCmpsPivots({ side: "left", frame, polygon }, parameters).entry(), { x: 0.01, z: 0.02 }));
    assert.ok(near(preparePhysicalIcpPlannerCmpsPivots({ side: "right", frame, polygon }, parameters).entry(), { x: 0.01, z: -0.02 }));
  });

  test("moves the exit pivot toward the upcoming landing within its bounds", () => {
    const exit = preparePhysicalIcpPlannerCmpsPivots({ side: "left", frame, polygon }, parameters).exit();
    // 0.03 / 3 + 0.03 = 0.04; 0.6 / 3 + 0.03 clamps to 0.08.
    assert.ok(near(exit({ x: 0.03, z: 0 }), { x: 0.04, z: 0.01 }));
    assert.ok(near(exit({ x: 0.6, z: 0 }), { x: 0.08, z: 0.01 }));
  });

  test("keeps a degenerate sole's exit on its vertex", () => {
    const exit = preparePhysicalIcpPlannerCmpsPivots(
      { side: "left", frame: { origin: { x: 1, z: 2 }, forward: { x: 1, z: 0 } }, polygon: [{ x: 0, y: 0 }] },
      parameters,
    ).exit();
    assert.deepEqual(exit({ x: 5, z: 5 }), { x: 1, z: 2 });
  });
});
