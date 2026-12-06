import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { contactBoundsDistance } from "./contactBoundsDistance";
import { contactWeaponFrameBounds } from "./contactWeaponFrameBounds";

describe("contactWeaponFrameBounds", () => {
  test("encloses a sphere and stays conservative at exact floating-point contact", () => {
    const bounds = contactWeaponFrameBounds(
      { radius: 0.1 },
      { position: { x: 1, y: -2, z: 3 } },
    );
    assert.ok(bounds.min.x <= 0.9 && bounds.min.x > 0.9 - 1e-14);
    assert.ok(bounds.max.x >= 1.1 && bounds.max.x < 1.1 + 1e-14);
    assert.ok(bounds.min.y <= -2.1 && bounds.max.y >= -1.9);
    assert.ok(bounds.min.z <= 2.9 && bounds.max.z >= 3.1);
    assert.equal(
      contactBoundsDistance(bounds, {
        min: { x: 0, y: -3, z: 2 },
        max: { x: 0.9, y: -1, z: 4 },
      }),
      0,
    );
  });

  test("encloses a tapered capsule with distinct endpoint radii", () => {
    const bounds = contactWeaponFrameBounds(
      { radius: 0.1, tailRadius: 0.3 },
      {
        position: { x: 0, y: 0, z: 0 },
        tail: { x: 1, y: -1, z: 2 },
      },
    );
    assert.ok(bounds.min.x <= -0.1 && bounds.max.x >= 1.3);
    assert.ok(bounds.min.y <= -1.3 && bounds.max.y >= 0.1);
    assert.ok(bounds.min.z <= -0.1 && bounds.max.z >= 2.3);
  });
});
