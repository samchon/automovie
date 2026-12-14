import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { singlePhysicalIcpPlannerSupport } from "./singlePhysicalIcpPlannerSupport";

const polygon = [
  { x: -0.1, y: -0.05 },
  { x: 0.1, y: -0.05 },
  { x: 0.1, y: 0.05 },
  { x: -0.1, y: 0.05 },
];
const leftFrame = { origin: { x: 0, z: -0.1 }, forward: { x: 1, z: 0 } };
const rightFrame = { origin: { x: 0.3, z: 0.1 }, forward: { x: 1, z: 0 } };

describe("singlePhysicalIcpPlannerSupport", () => {
  test("plans the support-sole trajectory backward from the mid-feet landing pivot", () => {
    const plan = singlePhysicalIcpPlannerSupport({
      support: { side: "left", frame: leftFrame, polygon },
      footstep: { side: "right", frame: rightFrame, polygon },
      omega: 3,
      parameters: {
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
        velocityDecay: 0.5,
      },
    });
    assert.equal(plan.kind, "single");
    assert.equal(plan.side, "left");
    assert.equal(plan.duration, 0.6);
    assert.equal(plan.decay, 0.5);
    assert.ok(Math.abs(plan.segments.world.initialCmp.x) < 1e-12);
    assert.ok(Math.abs(plan.segments.world.initialCmp.z + 0.1) < 1e-12);
    // Step length 0.3 * (1/3) + 0.025 = 0.125 clamps to the exit upper bound 0.08 m.
    assert.ok(Math.abs(plan.segments.world.finalCmp.x - 0.08) < 1e-12);
    assert.ok(Math.abs(plan.segments.world.finalCmp.z + 0.1) < 1e-12);
    // Final landing pivot lies midway between (0, -0.1) and (0.3, 0.1), i.e. (0.15, 0) at chicken = 0.5.
    // Backward propagation over onExit = 0.3 + 0.125 = 0.425 s and forward divergence over
    // endOfSpline - onInitial = 0.4 - 0.3 = 0.1 s yields the exact spline endpoint:
    //   end = exit + exp(-omega * (0.425 - 0.1)) * (final - exit).
    assert.ok(Math.abs(plan.segments.startOfSpline - 0.2) < 1e-12);
    assert.ok(Math.abs(plan.segments.endOfSpline - 0.4) < 1e-12);
    const expectedEndX: number = 0.08 + Math.exp(-3 * 0.325) * (0.15 - 0.08);
    const expectedEndZ: number = -0.1 + Math.exp(-3 * 0.325) * (0 - -0.1);
    assert.ok(Math.abs(plan.segments.world.end.position.x - expectedEndX) < 1e-12);
    assert.ok(Math.abs(plan.segments.world.end.position.z - expectedEndZ) < 1e-12);
    const expectedFinalCornerX: number = 0.08 + Math.exp(-3 * 0.425) * (0.15 - 0.08);
    const expectedInitialIcpX: number = Math.exp(-3 * 0.3) * expectedFinalCornerX;
    assert.ok(Math.abs(plan.segments.world.initialIcp.x - expectedInitialIcpX) < 1e-12);
  });
});
