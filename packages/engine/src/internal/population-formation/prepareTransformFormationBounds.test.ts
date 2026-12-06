import type { IAutoMovieFormationMotionState } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareTransformFormationBounds } from "./prepareTransformFormationBounds";

function motion(facingOffsetDeg: number): IAutoMovieFormationMotionState {
  return {
    translation: { x: 0, y: 1, z: 0 },
    facingOffsetDeg,
    spacingScale: { lateral: 1, depth: 1 },
  };
}

const close = (a: number, b: number): boolean => Math.abs(a - b) < 1e-14;

describe("prepareTransformFormationBounds", () => {
  const bounds = { min: { x: 0, y: 0, z: -1 }, max: { x: 4, y: 2, z: 1 } };

  test("lifts the box by the translation at zero facing", () => {
    const moved = prepareTransformFormationBounds(bounds, { x: 0, y: 0, z: 0 })(motion(0));
    assert.deepEqual(moved, { min: { x: 0, y: 1, z: -1 }, max: { x: 4, y: 3, z: 1 } });
  });

  test("bounds the turned corners after a quarter turn about the anchor", () => {
    // A 90-degree yaw carries x ∈ [0, 4] onto z ∈ [-4, 0] and z ∈ [-1, 1] onto x ∈ [-1, 1].
    const moved = prepareTransformFormationBounds(bounds, { x: 0, y: 0, z: 0 })(motion(90));
    assert.ok(close(moved.min.x, -1) && close(moved.max.x, 1), JSON.stringify(moved));
    assert.ok(close(moved.min.z, -4) && close(moved.max.z, 0), JSON.stringify(moved));
    assert.equal(moved.min.y, 1);
    assert.equal(moved.max.y, 3);
  });
});
