import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareCompose } from "./prepareCompose";

const quarterY = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
const base: IAutoMovieRigidTransform = { position: { x: 1, y: 0, z: 0 }, rotation: quarterY };
const offset: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 1 }, rotation: quarterY };

describe("prepareCompose", () => {
  test("turns the translation with the base in its axes: +Z under a quarter turn about +Y is +X", () => {
    const composed = prepareCompose(offset, "of")(base);
    assert.ok(Math.abs(composed.position.x - 2) < 1e-15 && Math.abs(composed.position.z) < 1e-15);
  });

  test("adds the translation unturned in world axes", () => {
    assert.deepEqual(prepareCompose(offset, "world")(base).position, { x: 1, y: 0, z: 1 });
  });

  test("composes the rotation after the base's in both axes: two quarter turns make a half turn", () => {
    for (const axes of ["of", "world"] as const) {
      const rotation = prepareCompose(offset, axes)(base).rotation;
      assert.ok(Math.abs(rotation.y - 1) < 1e-15 && Math.abs(rotation.w) < 1e-15);
    }
  });
});
