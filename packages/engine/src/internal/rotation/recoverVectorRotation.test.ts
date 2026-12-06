import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { recoverVectorRotation } from "./recoverVectorRotation";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
// A 90° turn about +Z.
const QUARTER_TURN: IAutoMovieQuaternion = {
  x: 0,
  y: 0,
  z: Math.sin(Math.PI / 4),
  w: Math.cos(Math.PI / 4),
};

describe("recoverVectorRotation", () => {
  test("recovers a rotation whose direct terms overflow", () => {
    // (a, a, 0) turned 90° about +Z is (−a, a, 0).
    const a: number = 1.7e308;
    const turned: IAutoMovieVector3 | null = recoverVectorRotation(
      QUARTER_TURN,
      { x: a, y: a, z: 0 },
    );
    assert.ok(turned !== null);
    assert.ok(Math.abs(turned.x + a) <= a * 1e-15, `x ${turned.x}`);
    assert.ok(Math.abs(turned.y - a) <= a * 1e-15, `y ${turned.y}`);
    assert.equal(turned.z, 0);
  });

  test("declines a quaternion component above one", () => {
    assert.equal(
      recoverVectorRotation({ x: 0, y: 0, z: 0, w: 2 }, { x: 1, y: 0, z: 0 }),
      null,
    );
  });

  test("declines a NaN quaternion instead of recursing", () => {
    assert.equal(
      recoverVectorRotation({ ...IDENTITY, x: NaN }, { x: 1, y: 0, z: 0 }),
      null,
    );
  });

  test("declines an infinite or NaN vector instead of recursing", () => {
    for (const v of [
      { x: Infinity, y: 0, z: 0 },
      { x: 0, y: -Infinity, z: 0 },
      { x: 0, y: 0, z: NaN },
    ])
      assert.equal(recoverVectorRotation(IDENTITY, v), null);
  });
});
