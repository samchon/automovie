import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { geometryQuadrupedLip } from "./geometryQuadrupedLip";

/** A level head half a metre long, its capsule 0.1 m in radius. */
const HEAD = { poll: { x: 0, y: 1, z: 0 }, nose: { x: 0, y: 1, z: 0.5 }, headRadius: 0.1 };

describe("geometryQuadrupedLip", (): void => {
  test("lays the lip parallel to the head with their tops tangent", (): void => {
    const lip = geometryQuadrupedLip(HEAD, { radius: 0.3, root: 0.6 });
    assert.ok(Math.abs(lip.radius - 0.03) < 1e-15);
    assert.ok(Math.abs(lip.root.y - 1.07) < 1e-15 && Math.abs(lip.root.z - 0.3) < 1e-15);
    assert.ok(Math.abs(lip.tip.y - 1.07) < 1e-15 && lip.tip.z === 0.5);
    assert.ok(Math.abs(lip.root.y + lip.radius - (HEAD.poll.y + HEAD.headRadius)) < 1e-15);
  });

  test("keeps the lip dorsal to a pitched head", (): void => {
    const pitched = { poll: { x: 0, y: 1, z: 0 }, nose: { x: 0, y: 0.6, z: 0.3 }, headRadius: 0.1 };
    const lip = geometryQuadrupedLip(pitched, { radius: 0.5, root: 0 });
    const offset = { y: lip.root.y - 1, z: lip.root.z };
    assert.ok(Math.abs(offset.y * -0.8 + offset.z * 0.6) < 1e-15);
    assert.ok(offset.y > 0);
    assert.ok(Math.abs(Math.hypot(offset.y, offset.z) - 0.05) < 1e-15);
  });

  test("refuses fractions outside their ranges and a head without length", (): void => {
    for (const profile of [
      { radius: 0, root: 0.5 },
      { radius: 1, root: 0.5 },
      { radius: 0.3, root: -0.1 },
      { radius: 0.3, root: 1 },
    ])
      assert.throws((): unknown => geometryQuadrupedLip(HEAD, profile), RangeError);
    assert.throws((): unknown => geometryQuadrupedLip({ ...HEAD, nose: HEAD.poll }, { radius: 0.3, root: 0.5 }), RangeError);
  });
});
