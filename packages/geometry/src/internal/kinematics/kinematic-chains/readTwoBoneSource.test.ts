import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieResolvedBone } from "@automovie/interface";

import { readTwoBoneSource } from "./readTwoBoneSource";

const H: number = Math.SQRT1_2;

function frame(bone: IAutoMovieResolvedBone["bone"], x: number, y: number): IAutoMovieResolvedBone {
  // Each joint is turned a quarter about +z in the world.
  const rotation = { x: 0, y: 0, z: H, w: H };
  return { bone, localRotation: rotation, worldPosition: { x, y, z: 0 }, worldRotation: rotation };
}

describe("readTwoBoneSource", () => {
  test("reads both segment lengths and aims each segment from its own rest direction", () => {
    const source = readTwoBoneSource({ upper: frame("leftUpperArm", 0, 0), lower: frame("leftLowerArm", 3, 0), end: { x: 3, y: 4, z: 0 } })!;
    assert.equal(source.l1, 3);
    assert.equal(source.l2, 4);
    assert.deepEqual(source.root, { x: 0, y: 0, z: 0 });
    // The upper segment rests along +x: aiming it there is no turn.
    const still = source.aimUpper({ x: 1, y: 0, z: 0 });
    assert.ok(Math.abs(still.w - 1) <= 1e-12);
    // The fore segment rests along world +y, which is local +x under the quarter turn.
    const fore = source.aimLower({ x: 1, y: 0, z: 0 });
    assert.ok(Math.abs(Math.abs(fore.w) - 1) <= 1e-12);
    // The inverse frames undo the quarter turn.
    assert.ok(Math.abs(source.upperInverse.z + H) <= 1e-12 && Math.abs(source.lowerInverse.w - H) <= 1e-12);
  });

  test("refuses a segment shorter than a micrometre", () => {
    assert.ok(readTwoBoneSource({ upper: frame("leftUpperArm", 0, 0), lower: frame("leftLowerArm", 1e-8, 0), end: { x: 1e-8, y: 1e-8, z: 0 } }) !== null);
    assert.equal(readTwoBoneSource({ upper: frame("leftUpperArm", 0, 0), lower: frame("leftLowerArm", 0, 0), end: { x: 1, y: 0, z: 0 } }), null);
    assert.equal(readTwoBoneSource({ upper: frame("leftUpperArm", 0, 0), lower: frame("leftLowerArm", 1, 0), end: { x: 1, y: 0, z: 0 } }), null);
  });
});
