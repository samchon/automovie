import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { initializePhysicalIcpPlannerSegments } from "./initializePhysicalIcpPlannerSegments";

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

describe("initializePhysicalIcpPlannerSegments", () => {
  test("centres the spline on the support change", () => {
    // start = 0.6 - 0.1, end = 0.6 + 0.1, total = 1.
    const s = initializePhysicalIcpPlannerSegments(input);
    assert.equal(s.total, 1);
    assert.ok(Math.abs(s.startOfSpline - 0.5) < 1e-12);
    assert.ok(Math.abs(s.endOfSpline - 0.7) < 1e-12);
  });

  test("leaves the minimum time on the final pivot", () => {
    // min(0.35, 0.4 - 0.05) = 0.35 left: end = 1 - 0.35.
    const s = initializePhysicalIcpPlannerSegments({ ...input, minimumTimeOnFinal: 0.35 });
    assert.ok(Math.abs(s.endOfSpline - 0.65) < 1e-12);
    assert.ok(Math.abs(s.startOfSpline - 0.5) < 1e-12);
  });

  test("starts and ends the spline on the exponential drifts", () => {
    const s = initializePhysicalIcpPlannerSegments(input);
    assert.ok(near(s.world.start.position, drift(input.initialIcp, input.initialCmp, 0.5)));
    assert.ok(near(s.world.end.position, drift(input.finalCorner, input.finalCmp, 0.1)));
  });

  test("keeps sole copies in the sole frame", () => {
    // Forward +x from the origin: world (x, z) is local (x, -z).
    const s = initializePhysicalIcpPlannerSegments(input);
    assert.deepEqual(s.sole.finalCmp, { x: 0.4, y: -0.1 });
    assert.deepEqual(s.sole.initialIcp, { x: 0.2, y: 0 });
  });
});
