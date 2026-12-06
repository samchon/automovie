import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { initializePhysicalIcpPlannerSegments } from "./initializePhysicalIcpPlannerSegments";
import { preparePhysicalIcpPlannerSegmentsCompute } from "./preparePhysicalIcpPlannerSegmentsCompute";

const omega: number = Math.log(2);
const sole = { origin: { x: 0, z: 0 }, forward: { x: 1, z: 0 } };
const input = {
  omega,
  onInitial: 0.6,
  onFinal: 0.4,
  maximumSplineDuration: 0.2,
  minimumTimeOnFinal: 0,
  initialIcp: { x: 0.2, z: 0 },
  finalCorner: { x: 0.5, z: 0.1 },
  initialCmp: { x: 0.1, z: 0 },
  finalCmp: { x: 0.4, z: 0.1 },
  sole,
};
// The capture point drift p + 2^t (xi0 - p) with omega = ln 2.
const drift = (xi: { x: number; z: number }, p: { x: number; z: number }, t: number) => ({
  x: p.x + 2 ** t * (xi.x - p.x),
  z: p.z + 2 ** t * (xi.z - p.z),
});
const near = (a: { x: number; z: number }, b: { x: number; z: number }): boolean =>
  Math.abs(a.x - b.x) < 1e-12 && Math.abs(a.z - b.z) < 1e-12;

describe("preparePhysicalIcpPlannerSegmentsCompute", () => {
  const segments = initializePhysicalIcpPlannerSegments(input);
  const compute = preparePhysicalIcpPlannerSegmentsCompute(segments);

  test("drifts from the initial capture point before the spline", () => {
    assert.ok(near(compute(0, sole).position, input.initialIcp));
    assert.ok(near(compute(0.25, sole).position, drift(input.initialIcp, input.initialCmp, 0.25)));
  });

  test("joins the spline at both ends", () => {
    assert.ok(near(compute(0.5, sole).position, segments.world.start.position));
    assert.ok(near(compute(0.7, sole).position, segments.world.end.position));
  });

  test("clamps times outside the plan", () => {
    assert.ok(near(compute(-1, sole).position, compute(0, sole).position));
    assert.ok(near(compute(9, sole).position, compute(1, sole).position));
  });

  test("carries the sole copies with a moved sole, fully at the start", () => {
    const moved = { origin: { x: 1, z: 2 }, forward: { x: 1, z: 0 } };
    assert.ok(near(compute(0, moved).position, { x: 1.2, z: 2 }));
  });
});
