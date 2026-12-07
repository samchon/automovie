import type { IAutoMovieMotionHumanColliders, IAutoMoviePhysicalShapeSphere } from "@automovie/interface";

import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanColliderDistance } from "./prepareHumanColliderDistance";

const ID = { x: 0, y: 0, z: 0, w: 1 } as const;

function placedSphere(
  x: number,
  radius: number,
): IAutoMovieMotionHumanColliders.IPlaced {
  const shape: IAutoMoviePhysicalShapeSphere = {
    id: `s-${x}`,
    kind: "sphere",
    material: "rigid",
    radius,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: ID },
  };
  return {
    bone: "hips",
    pose: { position: { x, y: 0, z: 0 }, rotation: ID },
    shapes: [shape],
  };
}

describe("prepareHumanColliderDistance", () => {
  test("returns the minimum clearance across placed colliders and throws on empty placements", () => {
    assert.throws(
      () =>
        prepareHumanColliderDistance([])(
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 },
        ),
      /colliders/,
    );
    const read = prepareHumanColliderDistance([
      placedSphere(1.0, 0.1),
      placedSphere(0.4, 0.05),
    ]);
    // Distance from origin-to-(0,1,0) line to sphere at x=0.4 (r=0.05) is 0.35 m (< 0.9 m).
    const hit = read({ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
    assert.equal(hit.bone, "hips");
    assert.ok(nclose(hit.distance, 0.35, 1e-12));
  });
});
