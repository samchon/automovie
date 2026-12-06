import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalInertiaSpin } from "./preparePhysicalInertiaSpin";

const H: number = Math.SQRT1_2;

describe("preparePhysicalInertiaSpin", () => {
  const part = { mass: 3, inertia: { x: 1, y: 2, z: 4 }, centerOfMass: { x: 1, y: -2, z: 0.5 }, inertiaRotation: { x: 0, y: 0, z: 0, w: 1 } };
  const spin = preparePhysicalInertiaSpin(part);

  it("is I ω about the part's own centre, with no parallel-axis term", () => {
    assert.deepEqual(spin({ x: 0, y: 0, z: 0, w: 1 }, { x: 1, y: 1, z: 1 }), { x: 1, y: 2, z: 4 });
  });

  it("turns the moments with the principal rotation", () => {
    const l = spin({ x: 0, y: 0, z: H, w: H }, { x: 1, y: 1, z: 1 });
    assert.ok(Math.abs(l.x - 2) <= 1e-12 && Math.abs(l.y - 1) <= 1e-12 && Math.abs(l.z - 4) <= 1e-12);
  });

  it("is linear in the angular velocity", () => {
    const q = { x: 0.1, y: 0.3, z: -0.2, w: Math.sqrt(0.86) };
    const a = spin(q, { x: 1, y: 0, z: 0 });
    const b = spin(q, { x: 0, y: 2, z: 0 });
    const sum = spin(q, { x: 1, y: 2, z: 0 });
    for (const axis of ["x", "y", "z"] as const) assert.ok(Math.abs(a[axis] + b[axis] - sum[axis]) <= 1e-12);
  });
});
