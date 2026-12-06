import type {
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShapeBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanArmHeld } from "./prepareHumanArmHeld";

/** A box of half extents 1/16, 1/32 and 1/8 m, its centre `at` in its frame. */
function box(at: IAutoMovieVector3): IAutoMoviePhysicalShapeBox {
  return {
    kind: "box",
    id: "box",
    material: "leather",
    transform: { position: at, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    halfExtents: { x: 1 / 16, y: 1 / 32, z: 1 / 8 },
  };
}

/** Points as sorted keys, an order-free comparison. */
function keys(points: readonly IAutoMovieVector3[]): string[] {
  return points.map(({ x, y, z }) => `${x} ${y} ${z}`).sort();
}

/** The eight corners of a box about `centre`, as keys. */
function corners(centre: IAutoMovieVector3, half: IAutoMovieVector3): string[] {
  const out: IAutoMovieVector3[] = [];
  for (const sx of [-1, 1])
    for (const sy of [-1, 1])
      for (const sz of [-1, 1])
        out.push({
          x: centre.x + sx * half.x,
          y: centre.y + sy * half.y,
          z: centre.z + sz * half.z,
        });
  return keys(out);
}

describe("prepareHumanArmHeld", () => {
  test("probes the corners of each shape at the object's offset from the hand", () => {
    const held: IAutoMovieMotionHumanColliders.IFramed = {
      pose: { position: { x: 0, y: 1 / 8, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      shapes: [box({ x: 0, y: 0, z: 1 / 4 })],
    };
    assert.deepStrictEqual(
      keys(prepareHumanArmHeld(held).probes),
      corners({ x: 0, y: 1 / 8, z: 1 / 4 }, { x: 1 / 16, y: 1 / 32, z: 1 / 8 }),
    );
  });

  test("turns the shapes by the object's rotation in the hand's frame", () => {
    // A half turn about y: x and z change sign, the box stays symmetric.
    const held: IAutoMovieMotionHumanColliders.IFramed = {
      pose: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
      shapes: [box({ x: 1 / 2, y: 0, z: 1 / 4 })],
    };
    assert.deepStrictEqual(
      keys(prepareHumanArmHeld(held).probes),
      corners({ x: -1 / 2, y: 0, z: -1 / 4 }, { x: 1 / 16, y: 1 / 32, z: 1 / 8 }),
    );
  });

  test("reaches the farthest of its shapes' bounding spheres from the hand", () => {
    const near: IAutoMovieVector3 = { x: 0, y: 0, z: 1 / 4 };
    const far: IAutoMovieVector3 = { x: 0, y: 3 / 4, z: 0 };
    const held: IAutoMovieMotionHumanColliders.IFramed = {
      pose: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      shapes: [box(near), box(far)],
    };
    // A box's sphere reaches its corners: its half diagonal.
    const radius: number = Math.hypot(1 / 16, 1 / 32, 1 / 8);
    const reach: number = prepareHumanArmHeld(held).far;
    assert.ok(Math.abs(reach - (3 / 4 + radius)) < 1e-15, `${reach}`);
    assert.equal(prepareHumanArmHeld(held).probes.length, 16);
  });

  test("keeps the object's own collider and adds nothing for no shapes", () => {
    const held: IAutoMovieMotionHumanColliders.IFramed = {
      pose: { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      shapes: [],
    };
    const prepared = prepareHumanArmHeld(held);
    assert.equal(prepared.collider, held);
    assert.deepStrictEqual([prepared.probes, prepared.far], [[], 0]);
  });
});
