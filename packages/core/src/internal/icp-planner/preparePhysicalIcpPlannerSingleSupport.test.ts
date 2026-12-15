import assert from "node:assert/strict";
import { describe, test } from "vitest";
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

describe("preparePhysicalIcpPlannerSingleSupport", () => {
  const plan = preparePhysicalIcpPlannerSingleSupport({
    support: { side: "left", frame: leftFrame, polygon },
    omega: 3,
    parameters,
  })({ side: "right", frame: rightFrame, polygon });

  test("lasts the swing on the support side", () => {
    assert.equal(plan.kind, "single");
    assert.equal(plan.side, "left");
    assert.equal(plan.duration, 0.6);
    assert.ok(Math.abs(plan.segments.total - 0.6) < 1e-12);
  });

  test("centres the spline on the swing split", () => {
    assert.ok(Math.abs(plan.segments.startOfSpline - 0.2) < 1e-12);
    assert.ok(Math.abs(plan.segments.endOfSpline - 0.4) < 1e-12);
  });

  test("pivots from the entry pivot to the exit pivot toward the footstep", () => {
    // Entry: the centroid. Exit: 0.3 / 3 + 0.025 clamps to 0.08 forward.
    assert.ok(near(plan.segments.world.initialCmp, { x: 0, z: -0.1 }));
    assert.ok(near(plan.segments.world.finalCmp, { x: 0.08, z: -0.1 }));
  });

  test("propagates the landing pivot backward to the spline end and the initial capture point, decaying by the declared rate", () => {
    const decaying = preparePhysicalIcpPlannerSingleSupport({
      support: { side: "left", frame: leftFrame, polygon },
      omega: 3,
      parameters: { ...parameters, velocityDecay: 0.5 },
    })({ side: "right", frame: rightFrame, polygon });
    assert.equal(decaying.decay, 0.5);
    // The final landing pivot lies midway between (0, -0.1) and (0.3, 0.1),
    // (0.15, 0) at chicken = 0.5. Backward propagation over onExit = 0.3 +
    // 0.125 = 0.425 s and forward divergence over endOfSpline - onInitial =
    // 0.4 - 0.3 = 0.1 s give the spline end exit + exp(-omega (0.425 - 0.1))
    // (final - exit).
    const end: number = Math.exp(-3 * 0.325);
    assert.ok(near(decaying.segments.world.end.position, {
      x: 0.08 + end * (0.15 - 0.08),
      z: -0.1 + end * (0 - -0.1),
    }));
    const finalCornerX: number = 0.08 + Math.exp(-3 * 0.425) * (0.15 - 0.08);
    assert.ok(Math.abs(decaying.segments.world.initialIcp.x - Math.exp(-3 * 0.3) * finalCornerX) < 1e-12);
  });

  test("takes a given swing time", () => {
    const short = preparePhysicalIcpPlannerSingleSupport({
      support: { side: "left", frame: leftFrame, polygon },
      omega: 3,
      parameters,
    })({ side: "right", frame: rightFrame, polygon }, 0.4);
    assert.equal(short.duration, 0.4);
  });
});
