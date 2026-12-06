import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSwingTwistProjection } from "./prepareSwingTwistProjection";

describe("prepareSwingTwistProjection", () => {
  const project = prepareSwingTwistProjection({ x: 0, y: 0, z: 2 });

  test("keeps a rotation about the axis", () => {
    // along = sqrt 1/2, so the projected length is one up to rounding.
    const twist = project({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 });
    assert.ok(twist !== null);
    assert.equal(twist.x, 0);
    assert.equal(twist.y, 0);
    assert.ok(Math.abs(twist.z - Math.SQRT1_2) <= 2e-16, `${twist.z}`);
    assert.ok(Math.abs(twist.w - Math.SQRT1_2) <= 2e-16, `${twist.w}`);
  });

  test("projects a perpendicular quarter turn to the identity", () => {
    const twist = project({ x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 });
    assert.deepEqual(twist, { x: 0, y: 0, z: 0, w: 1 });
  });

  test("keeps only the axial part of a mixed rotation", () => {
    // (0.5, 0.5, 0.5, 0.5) projects to (0, 0, 0.5, 0.5) / sqrt 1/2.
    const twist = project({ x: 0.5, y: 0.5, z: 0.5, w: 0.5 });
    assert.ok(twist !== null);
    assert.equal(twist.x, 0);
    assert.equal(twist.y, 0);
    assert.ok(Math.abs(twist.z - Math.SQRT1_2) <= 2e-16, `${twist.z}`);
    assert.ok(Math.abs(twist.w - Math.SQRT1_2) <= 2e-16, `${twist.w}`);
  });

  test("returns null for a half turn about a perpendicular axis", () => {
    assert.equal(project({ x: 1, y: 0, z: 0, w: 0 }), null);
  });
});
