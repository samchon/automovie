import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { geometryQuadrupedJaw } from "./geometryQuadrupedJaw";

/** A level head half a metre long, its capsule 0.1 m in radius. */
const HEAD = { poll: { x: 0, y: 1, z: 0 }, nose: { x: 0, y: 1, z: 0.5 }, headRadius: 0.1 };

describe("geometryQuadrupedJaw", (): void => {
  test("hangs the jaw parallel to the head with their undersides tangent", (): void => {
    const jaw = geometryQuadrupedJaw(HEAD, { radius: 0.4, hinge: 0.2 });
    assert.ok(Math.abs(jaw.radius - 0.04) < 1e-15);
    assert.ok(Math.abs(jaw.hinge.y - 0.94) < 1e-15 && Math.abs(jaw.hinge.z - 0.1) < 1e-15);
    assert.ok(Math.abs(jaw.chin.y - 0.94) < 1e-15 && jaw.chin.z === 0.5);
    assert.ok(Math.abs(jaw.hinge.y - jaw.radius - (HEAD.poll.y - HEAD.headRadius)) < 1e-15);
    // Forward cross down: the animal's left, +X.
    assert.equal(jaw.axis.x, 1);
    assert.ok(Math.abs(jaw.axis.y) + Math.abs(jaw.axis.z) === 0);
  });

  test("keeps the jaw ventral to a pitched head", (): void => {
    const pitched = { poll: { x: 0, y: 1, z: 0 }, nose: { x: 0, y: 0.6, z: 0.3 }, headRadius: 0.1 };
    const jaw = geometryQuadrupedJaw(pitched, { radius: 0.5, hinge: 0 });
    // The offset is perpendicular to the head's axis, toward the ground.
    const offset = { y: jaw.hinge.y - 1, z: jaw.hinge.z };
    assert.ok(Math.abs(offset.y * -0.8 + offset.z * 0.6) < 1e-15);
    assert.ok(offset.y < 0);
    assert.ok(Math.abs(Math.hypot(offset.y, offset.z) - 0.05) < 1e-15);
  });

  test("refuses fractions outside their ranges and a head without length", (): void => {
    for (const profile of [
      { radius: 0, hinge: 0.2 },
      { radius: 1, hinge: 0.2 },
      { radius: 0.4, hinge: -0.1 },
      { radius: 0.4, hinge: 1 },
    ])
      assert.throws((): unknown => geometryQuadrupedJaw(HEAD, profile), RangeError);
    assert.throws((): unknown => geometryQuadrupedJaw({ ...HEAD, nose: HEAD.poll }, { radius: 0.4, hinge: 0.2 }), RangeError);
  });
});
