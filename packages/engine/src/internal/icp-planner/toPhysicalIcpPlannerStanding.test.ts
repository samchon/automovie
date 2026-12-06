import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalIcpPlannerToolsDetach } from "./preparePhysicalIcpPlannerToolsDetach";
import { toPhysicalIcpPlannerStanding } from "./toPhysicalIcpPlannerStanding";

// Feet 0.2 m by 0.1 m, facing +x, so left of the walk is -z.
const polygon = [{ x: -0.1, y: -0.05 }, { x: 0.1, y: -0.05 }, { x: 0.1, y: 0.05 }, { x: -0.1, y: 0.05 }];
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

describe("toPhysicalIcpPlannerStanding", () => {
  // Side by side feet: the joint support spans x in [-0.1, 0.1], z in [-0.15, 0.15].
  const feet = {
    left: { side: "left" as const, frame: leftFrame, polygon },
    right: { side: "right" as const, frame: { ...rightFrame, origin: { x: 0, z: 0.1 } }, polygon },
  };
  const hold = (center: { x: number; z: number }, desired: { x: number; z: number }) => {
    const plan = toPhysicalIcpPlannerStanding({ feet, support: "left", desired, center, parameters: { ...parameters, holdShrink: 0.02 } });
    const frame = plan.initial.frame === "midFeet" ? plan.fallback : leftFrame;
    return { plan, at: preparePhysicalIcpPlannerToolsDetach(frame)(plan.initial.state) };
  };

  test("holds a centre inside the shrunk support at rest", () => {
    const { at } = hold({ x: 0.03, z: 0.05 }, { x: 0, z: 0 });
    assert.ok(near(at.position, { x: 0.03, z: 0.05 }));
    assert.deepEqual(at.velocity, { x: 0, z: 0 });
  });

  test("projects an outside centre onto the shrunk support", () => {
    const { at } = hold({ x: 0.5, z: 0 }, { x: 0, z: 0 });
    assert.ok(near(at.position, { x: 0.08, z: 0 }));
  });

  test("starts on the mid-feet frame only when the target is nearer it than the support", () => {
    assert.equal(hold({ x: 0, z: 0 }, { x: 0, z: 0.01 }).plan.initial.frame, "midFeet");
    assert.equal(hold({ x: 0, z: 0 }, { x: 0, z: -0.1 }).plan.initial.frame, "left");
  });
});
