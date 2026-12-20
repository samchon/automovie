import { AutoMovieGeometryQuaternion } from "../../../math/algebra/AutoMovieGeometryQuaternion";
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

test("read the lower rest rotation once for all targets and skip it for a collapsed link", () => {
  let rotations: number = 0;
  function bind(mid: number): ReturnType<typeof prepareTwoBoneChainArticulation> {
    return prepareTwoBoneChainArticulation({
      upper: at(0),
      lower: {
        worldPosition: { x: 0, y: mid, z: 0 },
        get worldRotation(): IAutoMovieQuaternion {
          ++rotations;
          return REST;
        },
      },
      end: { x: 0, y: -2, z: 0 },
    });
  }
  assert.equal(bind(0), null);
  assert.equal(rotations, 0);
  const chain = bind(-1);
  assert.ok(chain);
  assert.equal(rotations, 1);
  const straight = chain.target({ x: 0, y: -2, z: 0 });
  assert.ok(straight);
  for (const x of [1, -1, 1]) {
    const bent = chain.target({ x, y: -1, z: 0 })!.solve();
    const elbow = rotateVector(bent.upper, DOWN);
    const forearm = rotateVector(multiply(bent.upper, bent.lower), DOWN);
    assert.ok(Math.hypot(elbow.x + forearm.x - x, elbow.y + forearm.y + 1, elbow.z + forearm.z) <= 1e-12);
    assert.ok(Math.abs(Math.abs(straight.solve().lower.w) - 1) <= 1e-12);
  }
  assert.equal(rotations, 1);
  const changed = bind(-0.5);
  assert.ok(changed);
  assert.equal(rotations, 2);
  const bent = changed.target({ x: 1, y: -1, z: 0 })!.solve();
  const elbow = rotateVector(bent.upper, DOWN);
  const forearm = rotateVector(multiply(bent.upper, bent.lower), DOWN);
  assert.ok(Math.hypot(
    0.5 * elbow.x + 1.5 * forearm.x - 1,
    0.5 * elbow.y + 1.5 * forearm.y + 1,
    0.5 * elbow.z + 1.5 * forearm.z,
  ) <= 1e-12);
  assert.equal(rotations, 2);
});
