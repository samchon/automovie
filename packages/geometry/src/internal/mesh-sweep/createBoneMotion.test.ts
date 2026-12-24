import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieResolvedBone } from "@automovie/interface";

import { createBoneMotion } from "./createBoneMotion";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const QUARTER_Y = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

function bone(name: "chassis" | "mast", at: [number, number, number], rotation = IDENTITY): IAutoMovieResolvedBone {
  return {
    bone: name,
    localRotation: rotation,
    worldPosition: { x: at[0], y: at[1], z: at[2] },
    worldRotation: rotation,
  } as IAutoMovieResolvedBone;
}

const close = (a: { x: number; y: number; z: number }, b: [number, number, number]): boolean =>
  Math.hypot(a.x - b[0], a.y - b[1], a.z - b[2]) < 1e-12;

describe("createBoneMotion", () => {
  test("carries a bone's point by P + Q R^-1 (p - O)", () => {
    // At rest the chassis sits at the origin; posed, at (1, 0, 0) turned a
    // quarter about +y, which takes +x to -z.
    const motion = createBoneMotion({ rest: [bone("chassis", [0, 0, 0])], posed: [bone("chassis", [1, 0, 0], QUARTER_Y)] });
    const chassis = motion("chassis");
    assert.ok(close(chassis.apply({ x: 1, y: 0, z: 0 }), [1, 0, -1]));
    assert.ok(close(chassis.apply({ x: 0, y: 2, z: 0 }), [1, 2, 0]));
    assert.ok(Math.abs(chassis.rotation.y - Math.SQRT1_2) < 1e-15 && Math.abs(chassis.rotation.w - Math.SQRT1_2) < 1e-15);
  });

  test("moves relative to a turned rest frame", () => {
    // Rest already turned a quarter about +y: posed at the same turn, the
    // bone only translates.
    const motion = createBoneMotion({ rest: [bone("mast", [0, 1, 0], QUARTER_Y)], posed: [bone("mast", [0, 1, 3], QUARTER_Y)] });
    assert.ok(close(motion("mast").apply({ x: 0.5, y: 1, z: 0 }), [0.5, 1, 3]));
  });

  test("answers each bone with the motion prepared for it, in any read order", () => {
    const motion = createBoneMotion({
      rest: [bone("chassis", [0, 0, 0]), bone("mast", [0, 1, 0])],
      posed: [bone("mast", [0, 1, 0], QUARTER_Y), bone("chassis", [2, 0, 0])],
    });
    const mast = motion("mast");
    const chassis = motion("chassis");
    assert.equal(motion("mast"), mast);
    assert.ok(close(chassis.apply({ x: 0, y: 0, z: 1 }), [2, 0, 1]));
    assert.ok(close(mast.apply({ x: 1, y: 1, z: 0 }), [0, 1, -1]));
  });

  test("refuses a bone missing from either pose at its read", () => {
    const motion = createBoneMotion({ rest: [bone("chassis", [0, 0, 0])], posed: [bone("mast", [0, 1, 0])] });
    assert.throws(() => motion("chassis"), /bone chassis is missing/);
    assert.throws(() => motion("mast"), /bone mast is missing/);
  });
});
