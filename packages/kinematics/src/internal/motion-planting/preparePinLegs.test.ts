import { plantedFoot } from "../test/engine/plantedFoot";
import { AutoMovieGeometrySkeletonBonesOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { preparePinLegs } from "./preparePinLegs";

const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;

describe("preparePinLegs", () => {
  const foot: number = BONE_INDEX.leftFoot;
  function frame(y: number) {
    return plantedFoot(0, y, foot);
  }
  const legs: Parameters<typeof preparePinLegs>[0]["legs"] = [{ foot: "leftFoot", upper: "leftUpperLeg", lower: "leftLowerLeg" }];
  test("pins static ground contacts by bone index", () => {
    const pin = preparePinLegs({ legs, groundAt: () => 0, tolerance: 0.01 })([0, 1]);
    const { plants } = pin([frame(0), frame(0.5)]);
    assert.deepEqual(plants.map((p) => [p.foot, p.start, p.end]), [["leftFoot", 0, 0]]);
  });
  test("refuses a negative tolerance only when a leg reads it", () => {
    assert.throws(() => preparePinLegs({ legs, groundAt: () => 0, tolerance: -0.1 }));
    preparePinLegs({ legs: [], groundAt: () => 0, tolerance: -0.1 });
  });
  test("reads a timed support in place of the ground", () => {
    const pin = preparePinLegs({ legs, groundAt: () => 99, tolerance: 0.01, support: { boundaries: [], at: () => 0 } })([0]);
    assert.equal(pin([frame(0)]).plants.length, 1);
  });
});
