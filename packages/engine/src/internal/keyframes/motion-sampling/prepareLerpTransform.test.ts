import type { IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareLerpTransform } from "./prepareLerpTransform";

const HALF: number = Math.SQRT1_2;

describe("prepareLerpTransform", () => {
  const turned: IAutoMovieTransform = {
    translation: { x: 2, y: 0, z: 0 },
    rotation: { x: 0, y: HALF, z: 0, w: HALF },
    scale: { x: 3, y: 1, z: 1 },
  };

  test("lerps translation and scale and slerps rotation from an unset identity side", () => {
    const halfway = prepareLerpTransform(null, turned)(0.5)!;
    assert.deepEqual(halfway.translation, { x: 1, y: 0, z: 0 });
    assert.deepEqual(halfway.scale, { x: 2, y: 1, z: 1 });
    // Half of a quarter turn about +Y.
    assert.ok(Math.abs(halfway.rotation.y - Math.sin(Math.PI / 8)) <= 1e-12);
    assert.ok(Math.abs(halfway.rotation.w - Math.cos(Math.PI / 8)) <= 1e-12);
    const home = prepareLerpTransform(turned, null)(1)!;
    assert.deepEqual(home.translation, { x: 0, y: 0, z: 0 });
    assert.deepEqual(home.scale, { x: 1, y: 1, z: 1 });
    assert.ok(Math.abs(home.rotation.y) <= 1e-12 && Math.abs(home.rotation.w - 1) <= 1e-12);
  });

  test("leaves the transform unset when both sides are", () => {
    assert.equal(prepareLerpTransform(null, null)(0.5), null);
  });
});
