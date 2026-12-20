import { AutoMovieGeometrySkeletonBonesOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { preparePinLegs } from "./preparePinLegs";

const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;

describe("preparePinLegs", () => {
  const foot: number = BONE_INDEX.leftFoot;
  const frame = (y: number) => { const bones: { worldPosition: { x: number; y: number; z: number } }[] = []; bones[foot] = { worldPosition: { x: 0, y, z: 0 } }; return bones; };
  const legs = [{ foot: "leftFoot", upper: "leftUpperLeg", lower: "leftLowerLeg" }];
  test("pins static ground contacts by bone index", () => {
    const pin = preparePinLegs({ legs, groundAt: () => 0, tolerance: 0.01 } as never)([0, 1]);
    const { plants } = pin([frame(0), frame(0.5)] as never);
    assert.deepEqual(plants.map((p) => [p.foot, p.start, p.end]), [["leftFoot", 0, 0]]);
  });
  test("refuses a negative tolerance only when a leg reads it", () => {
    assert.throws(() => preparePinLegs({ legs, groundAt: () => 0, tolerance: -0.1 } as never));
    preparePinLegs({ legs: [], groundAt: () => 0, tolerance: -0.1 } as never);
  });
  test("reads a timed support in place of the ground", () => {
    const pin = preparePinLegs({ legs, groundAt: () => 99, tolerance: 0.01, support: { boundaries: [], at: () => 0 } } as never)([0]);
    assert.equal(pin([frame(0)] as never).plants.length, 1);
  });
});
