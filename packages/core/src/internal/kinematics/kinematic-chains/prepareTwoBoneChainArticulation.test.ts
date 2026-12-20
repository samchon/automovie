import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareTwoBoneChainArticulation } from "./prepareTwoBoneChainArticulation";

const multiply = AutoMovieGeometryQuaternion.multiply;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;

const REST: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const DOWN: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };

function at(y: number): {
  worldPosition: IAutoMovieVector3;
  worldRotation: IAutoMovieQuaternion;
} {
  return { worldPosition: { x: 0, y, z: 0 }, worldRotation: REST };
}

describe("prepareTwoBoneChainArticulation", () => {
  test("bends in the supplied plane and extends no farther than both links", () => {
    const prepare = prepareTwoBoneChainArticulation;
    const chain = { upper: at(0), lower: at(-1), end: { x: 0, y: -2, z: 0 } };
    const fit = prepare(chain);
    assert.ok(fit);
    const target = { x: 1, y: -1, z: 0 };
    for (const normal of [undefined, { x: 0, y: 0, z: 1 }]) {
      const art = fit.target(target)?.solve(normal);
      assert.ok(art);
      const middle = rotateVector(art.upper, DOWN);
      const last = rotateVector(
        multiply(art.upper, art.lower),
        DOWN,
      );
      assert.ok(
        Math.hypot(
          middle.x + last.x - 1,
          middle.y + last.y + 1,
          middle.z + last.z,
        ) <= 1e-12,
      );
      if (normal === undefined)
        assert.ok(Math.hypot(middle.x, middle.y + 1, middle.z) <= 1e-12);
    }
    for (const y of [-2, -5]) {
      const straight = fit.target({ x: 0, y, z: 0 })?.solve();
      assert.ok(straight);
      for (const q of [straight.upper, straight.lower])
        assert.ok(Math.abs(Math.abs(q.w) - 1) <= 1e-12);
    }
    assert.equal(fit.target({ x: 0, y: 0, z: 0 }), null);
    assert.equal(prepare({ ...chain, lower: at(0) }), null);
    assert.equal(prepare({ ...chain, end: DOWN }), null);
  });
});
