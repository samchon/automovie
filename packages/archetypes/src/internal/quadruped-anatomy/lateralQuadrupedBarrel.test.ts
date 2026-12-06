import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { lateralQuadrupedBarrel } from "./lateralQuadrupedBarrel";

describe("lateralQuadrupedBarrel", (): void => {
  test("is the part's +X turned by its frame", (): void => {
    const identity = { translation: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };
    assert.deepEqual(lateralQuadrupedBarrel({ frame: identity }), { x: 1, y: 0, z: 0 });
    // A half turn about +Z sends +X to -X.
    const flipped = { ...identity, rotation: { x: 0, y: 0, z: 1, w: 0 } };
    const unit = lateralQuadrupedBarrel({ frame: flipped });
    assert.ok(Math.abs(unit.x + 1) < 1e-15);
    assert.ok(Math.abs(unit.y) < 1e-15 && Math.abs(unit.z) < 1e-15);
  });

  test("turns a quarter about +Y toward -Z", (): void => {
    const angle: number = Math.PI / 4;
    const quarter = {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: Math.sin(angle), z: 0, w: Math.cos(angle) },
      scale: { x: 1, y: 1, z: 1 },
    };
    const unit = lateralQuadrupedBarrel({ frame: quarter });
    assert.ok(Math.abs(unit.x) < 1e-15 && Math.abs(unit.y) < 1e-15);
    assert.ok(Math.abs(unit.z + 1) < 1e-15);
  });
});
