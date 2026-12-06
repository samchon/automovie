import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { swingPhysicalStanceJointTarget } from "./swingPhysicalStanceJointTarget";

describe("swingPhysicalStanceJointTarget", () => {
  const about = (axis: { x: number; y: number; z: number }, angle: number) => ({
    x: axis.x * Math.sin(angle / 2),
    y: axis.y * Math.sin(angle / 2),
    z: axis.z * Math.sin(angle / 2),
    w: Math.cos(angle / 2),
  });
  const times = (a: ReturnType<typeof about>, b: ReturnType<typeof about>) => ({
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  });
  const y = { x: 0, y: 1, z: 0 };

  test("removes the twist about the axis from swing times twist", () => {
    const swing = about({ x: 1, y: 0, z: 0 }, 0.4);
    const q = swingPhysicalStanceJointTarget(times(swing, about(y, 0.7)), y);
    for (const k of ["x", "y", "z", "w"] as const) assert.ok(Math.abs(q[k] - swing[k]) < 1e-12);
  });

  test("leaves a pure twist as the identity", () => {
    const q = swingPhysicalStanceJointTarget(about(y, 1.2), y);
    assert.ok(Math.abs(q.w - 1) < 1e-12 && Math.hypot(q.x, q.y, q.z) < 1e-12);
  });

  test("keeps a half-turn swing whose twist is undefined", () => {
    const q = { x: 1, y: 0, z: 0, w: 0 };
    assert.equal(swingPhysicalStanceJointTarget(q, y), q);
  });
});
