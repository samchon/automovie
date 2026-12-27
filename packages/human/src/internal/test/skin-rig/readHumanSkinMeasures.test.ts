import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { compareHumanSketchMeasures } from "./compareHumanSketchMeasures";
import { readHumanSkinMeasures } from "./readHumanSkinMeasures";
import { triangulateHumanSketches } from "./triangulateHumanSketches";

test.each([
  [undefined, ["chestBreadth 5 / 5 mm"]],
  // What stands beyond the ribs is left out. Ribs that are off by more than the limit of 2 mm still fail, whatever stands beside them.
  [5, []],
  [2.5, ["chestBreadth 2.5 / 2.5 mm"]],
  [8, ["chestBreadth -3 / -3 mm"]],
] as const)("a missing wrist and waist preserve the independently reached chest on both diagonals, with %s beyond the ribs", (beyond, chest): void => {
  // A 120 mm prism with 40 mm breadth and 32 mm depth. The chest tape
  // reaches (8,52,16) from (20,100,0). The wrist is above the prism
  // and the first section of the waist search lies below it.
  const ring = (y: number): AutoMovieVector3Tuple[] => [[20, y, 0], [10, y, 16], [-10, y, 16], [-20, y, 0], [0, y, -16]];
  const joints: Readonly<Record<string, AutoMovieVector3Tuple>> = {
    hips: [0, -100, 0], spine: [0, 20, 0], chest: [0, 70, 0], neck: [0, 95, 0], atlas: [0, 110, 0],
    leftUpperArm: [40, 90, 0], leftLowerArm: [40, 150, 0], leftHand: [40, 200, 0],
    leftUpperLeg: [10, 30, 0], leftLowerLeg: [10, 15, 0], leftFoot: [10, 5, 0],
    leftHalluxProximal: [5, 5, 10], leftToe5Proximal: [15, 5, 10],
    leftThumbProximal: [38, 210, 0], leftThumbDistal: [38, 220, 0],
    leftIndexProximal: [36, 214, 0], leftMiddleProximal: [40, 214, 0], leftLittleProximal: [44, 214, 0],
  };
  const stated = {
    sex: "female", sideNeckPointHeight: 100, sideNeckToBustPoint: 52, bustPointWidth: 16,
    cervicaleHeight: 98, glutealFurrowHeight: 18, waistHeight: 30, forearmLength: 50, midpatellaHeight: 15,
    chestBreadth: 35, chestDepth: 32, axillaHeight: 80, biacromialBreadth: 60, underbustCircumference: 120, waistCircumference: 100,
  } as IAutoMovieHumanBodyMeasures;
  const calls: boolean[] = [];
  const errors = compareHumanSketchMeasures({ chestBreadth: 35, chestDepth: 32, wristDepth: 10 }, [], (flip) => {
    calls.push(flip);
    return readHumanSkinMeasures({
      ...triangulateHumanSketches([{ owner: "trunk", sketch: {
        detail: 1, rows: [ring(0), ring(120)], start: [0, 0, 0], end: [0, 120, 0],
      } }], flip),
      joints, stated, separateTrunk: true, ...(beyond !== undefined && { flanks: () => beyond }),
    });
  });
  assert.deepEqual(calls, [false, true]);
  for (const message of errors.slice(0, 2)) {
    assert.match(message, /wristCircumference/u);
    assert.match(message, /waist/u);
  }
  assert.deepEqual(errors.slice(2), [...chest, "wristDepth missing / missing mm"]);
});
