import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalIcpPlannerSingle } from "./preparePhysicalIcpPlannerSingle";
import { preparePhysicalIcpPlannerSingleSupport } from "./preparePhysicalIcpPlannerSingleSupport";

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

describe("preparePhysicalIcpPlannerSingle", () => {
  const plan = preparePhysicalIcpPlannerSingleSupport({
    support: { side: "left", frame: leftFrame, polygon },
    omega: 3,
    parameters,
  })({ side: "right", frame: rightFrame, polygon });
  const read = preparePhysicalIcpPlannerSingle(plan);

  test("rides on the support sole only", () => {
    const start = read(0, { left: leftFrame, right: rightFrame }).position;
    assert.ok(near(start, plan.segments.world.initialIcp));
    const movedRight = read(0, { left: leftFrame, right: { ...rightFrame, origin: { x: 5, z: 5 } } }).position;
    assert.ok(near(movedRight, start));
    const movedLeft = read(0, { left: { ...leftFrame, origin: { x: 1, z: -0.1 } }, right: rightFrame }).position;
    assert.ok(near(movedLeft, { x: start.x + 1, z: start.z }));
  });
});
