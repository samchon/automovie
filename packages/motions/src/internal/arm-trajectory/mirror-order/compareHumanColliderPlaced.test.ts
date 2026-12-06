import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { compareHumanColliderPlaced } from "./compareHumanColliderPlaced";

describe("compareHumanColliderPlaced", () => {
  const placed = (
    bone: IAutoMovieMotionHumanColliders.IPlaced["bone"],
    x: number,
    qy: number,
  ): IAutoMovieMotionHumanColliders.IPlaced => ({
    bone,
    pose: { position: { x, y: 1, z: 0 }, rotation: { x: 0, y: qy, z: 0, w: 1 } },
    shapes: [],
  });

  test("orders by the bone's name, then the position, then the rotation", () => {
    assert.equal(compareHumanColliderPlaced(placed("chest", 9, 9), placed("hips", 0, 0)), -1);
    assert.equal(compareHumanColliderPlaced(placed("hips", -1, 9), placed("hips", 1, 0)), -1);
    assert.equal(compareHumanColliderPlaced(placed("hips", 1, -0), placed("hips", 1, 0)), -1);
    assert.equal(compareHumanColliderPlaced(placed("hips", 1, 0), placed("hips", 1, 0)), 0);
  });

  test("reverses when the two are exchanged", () => {
    const a = placed("hips", -0, 0);
    const b = placed("hips", 0, 0);
    assert.deepStrictEqual([compareHumanColliderPlaced(a, b), compareHumanColliderPlaced(b, a)], [-1, 1]);
  });
});
