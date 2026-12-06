import type { IAutoMovieBone, IAutoMovieModel } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { physicalModelRestTransforms } from "./physicalModelRestTransforms";

const TURN_Z = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };

describe("physicalModelRestTransforms", () => {
  it("composes unscaled rest transforms down the tree whatever the bone order", () => {
    // The hips at (0, 1, 0) turn a quarter about Z, so the spine's rest offset
    // (2, 0, 0) lands at (0, 3, 0) and inherits the turn.
    const rests = physicalModelRestTransforms(
      model([bone("spine", "hips", { x: 2, y: 0, z: 0 }), bone("hips", null, { x: 0, y: 1, z: 0 }, TURN_Z)]),
    );
    assert.deepEqual(rests.map((rest) => rest.bone), ["hips", "spine"]);
    const spine = rests[1]!.neutral;
    for (const [actual, expected] of [
      [spine.position.x, 0],
      [spine.position.y, 3],
      [spine.position.z, 0],
      [spine.rotation.z, Math.SQRT1_2],
      [spine.rotation.w, Math.SQRT1_2],
    ] as const)
      assert.ok(Math.abs(actual - expected) <= 1e-15, `${actual} vs ${expected}`);
  });

  it("returns nothing for a model without a skeleton", () => {
    assert.deepEqual(physicalModelRestTransforms({ ...model([]), skeleton: null }), []);
  });

  it("refuses duplicate bones, several roots or a disconnected tree", () => {
    const origin = { x: 0, y: 0, z: 0 };
    assert.throws(() => physicalModelRestTransforms(model([bone("hips", null, origin), bone("hips", null, origin)])), /unique/);
    assert.throws(() => physicalModelRestTransforms(model([bone("hips", null, origin), bone("chest", null, origin)])), /one root/);
    assert.throws(
      () => physicalModelRestTransforms(model([bone("hips", null, origin), bone("spine", "chest", origin)])),
      /disconnected/,
    );
  });
});

function bone(
  name: IAutoMovieBone["bone"],
  parent: IAutoMovieBone["parent"],
  translation: { x: number; y: number; z: number },
  rotation = { x: 0, y: 0, z: 0, w: 1 },
): IAutoMovieBone {
  return {
    bone: name,
    parent,
    rest: { translation, rotation, scale: { x: 2, y: 2, z: 2 } },
    constraint: null,
  };
}

function model(bones: IAutoMovieBone[]): IAutoMovieModel {
  return {
    id: "model",
    name: null,
    origin: "generated",
    parts: [],
    skeleton: { id: "skeleton", bones },
    body: null,
    materials: [],
    asset: null,
  };
}
