import type { IAutoMovieFormationMotionState } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareTransformFormationPoint } from "./prepareTransformFormationPoint";

function motion(
  facingOffsetDeg: number,
  lateral: number = 1,
  depth: number = 1,
  translation = { x: 0, y: 0, z: 0 },
): IAutoMovieFormationMotionState {
  return { translation, facingOffsetDeg, spacingScale: { lateral, depth } };
}

describe("prepareTransformFormationPoint", () => {
  const anchor = { x: 10, y: 0, z: -5 };

  test("returns the designed point at rest and adds a translation", () => {
    const read = prepareTransformFormationPoint({ x: 12, y: 1, z: -5 }, anchor);
    assert.deepEqual(read(motion(0)), { x: 12, y: 1, z: -5 });
    assert.deepEqual(read(motion(0, 1, 1, { x: 1, y: 2, z: 3 })), { x: 13, y: 3, z: -2 });
  });

  test("turns the point about the anchor by the facing offset", () => {
    // 2 m to the anchor's +X turns onto its -Z under a 90-degree yaw.
    const point = prepareTransformFormationPoint({ x: 12, y: 0, z: -5 }, anchor)(motion(90));
    assert.ok(Math.abs(point.x - 10) < 1e-14);
    assert.ok(Math.abs(point.z + 7) < 1e-14);
  });

  test("scales spacing in the unit's own axes under its base heading", () => {
    // With base heading 90, the unit's lateral axis lies along world -Z.
    const read = prepareTransformFormationPoint({ x: 10, y: 0, z: -7 }, anchor, 90);
    const point = read(motion(0, 2, 1));
    assert.ok(Math.abs(point.x - 10) < 1e-14);
    assert.ok(Math.abs(point.z + 9) < 1e-14);
    // Depth scale leaves a purely lateral point in place.
    const still = read(motion(0, 1, 3));
    assert.ok(Math.abs(still.z + 7) < 1e-14 && Math.abs(still.x - 10) < 1e-14);
  });
});
