import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieChainBone, IAutoMovieQuaternion } from "@automovie/interface";

import type { ITwoBoneSource } from "./ITwoBoneSource";
import { prepareTwoBoneTarget } from "./prepareTwoBoneTarget";

const Q: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function source(): ITwoBoneSource {
  const frame: IAutoMovieChainBone = { worldPosition: { x: 0, y: 0, z: 0 }, worldRotation: Q };
  return {
    frames: { upper: frame, lower: frame, end: { x: 7, y: 0, z: 0 } },
    root: { x: 1, y: 1, z: 1 },
    l1: 3,
    l2: 4,
    upperInverse: Q,
    lowerInverse: Q,
    aimUpper: () => Q,
    aimLower: () => Q,
  };
}

describe("prepareTwoBoneTarget", () => {
  test("aims along the unit reach from the root and keeps the target point", () => {
    const point = { x: 1, y: 1, z: 6 };
    const target = prepareTwoBoneTarget(source())(point)!;
    assert.equal(target.point, point);
    assert.deepEqual(target.axis, { x: 0, y: 0, z: 1 });
    // A 3-4-5 triangle: the upper segment lifts acos(3/5) off the reach line, in degrees.
    assert.ok(Math.abs(target.lift - (Math.acos(0.6) * 180) / Math.PI) <= 1e-9);
  });

  test("refuses a target on the root", () => {
    assert.equal(prepareTwoBoneTarget(source())({ x: 1, y: 1, z: 1 }), null);
    assert.equal(prepareTwoBoneTarget(source())({ x: 1, y: 1, z: 1 + 2 ** -50 }), null);
  });

  test("aims at a target however close it stands", () => {
    const target = prepareTwoBoneTarget(source())({ x: 1, y: 1, z: 1 + 1e-9 })!;
    assert.deepEqual(target.axis, { x: 0, y: 0, z: 1 });
  });
});
