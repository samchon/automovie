import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { geometryQuadrupedNostrils } from "./geometryQuadrupedNostrils";

/** A level head half a metre long, its capsule 0.1 m in radius. */
const HEAD = { poll: { x: 0, y: 1, z: 0 }, nose: { x: 0, y: 1, z: 0.5 }, headRadius: 0.1 };

describe("geometryQuadrupedNostrils", (): void => {
  test("sets the pair 45° to either side of the muzzle, inside the nose cap", (): void => {
    const pair = geometryQuadrupedNostrils(HEAD, { radius: 0.2, back: 0 });
    assert.ok(Math.abs(pair.radius - 0.02) < 1e-15);
    const reach: number = 0.08 * Math.SQRT1_2;
    assert.ok(Math.abs(pair.left.x - reach) < 1e-15 && Math.abs(pair.left.z - (0.5 + reach)) < 1e-15);
    assert.ok(Math.abs(pair.right.x + reach) < 1e-15 && Math.abs(pair.right.z - (0.5 + reach)) < 1e-15);
    assert.equal(pair.left.y, 1);
  });

  test("mirrors the pair and swings it back toward the flanks", (): void => {
    const pair = geometryQuadrupedNostrils(HEAD, { radius: 0.2, back: 0.5 });
    assert.equal(pair.left.x, -pair.right.x);
    assert.equal(pair.left.z, pair.right.z);
    // Lateral 1 against forward 0.5: the direction leans 63.4° off the muzzle.
    assert.ok(Math.abs(pair.left.x / (pair.left.z - 0.5) - 2) < 1e-14);
    assert.ok(Math.abs(Math.hypot(pair.left.x, pair.left.z - 0.5) - 0.08) < 1e-15);
  });

  test("refuses fractions outside their ranges and a head without length", (): void => {
    for (const profile of [
      { radius: 0, back: 0.5 },
      { radius: 1, back: 0.5 },
      { radius: 0.2, back: -0.1 },
      { radius: 0.2, back: 1 },
    ])
      assert.throws((): unknown => geometryQuadrupedNostrils(HEAD, profile), RangeError);
    assert.throws((): unknown => geometryQuadrupedNostrils({ ...HEAD, nose: HEAD.poll }, { radius: 0.2, back: 0 }), RangeError);
  });
});
