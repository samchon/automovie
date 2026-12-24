import assert from "node:assert/strict";

import type { IAutoMovieGarmentStretchSet } from "@automovie/interface";
import { test } from "vitest";

import { garmentRegionPlanes } from "./garmentRegionPlanes";

type IBound = IAutoMovieGarmentStretchSet.IBound;

const joints: Parameters<typeof garmentRegionPlanes>[0] = {
  leftUpperLeg: { x: 0, y: 1, z: -0.1 },
  rightUpperLeg: { x: 0, y: 1, z: 0.1 },
  leftUpperArm: { x: 0, y: 1.5, z: -0.2 },
  rightUpperArm: { x: 0, y: 1.5, z: 0.2 },
  leftLowerArm: { x: 0.3, y: 1.5, z: -0.2 },
  leftHand: { x: 0.6, y: 1.5, z: -0.2 },
};

/** Which corners of a face lie within one bound. */
function within(corners: readonly number[], bound: IBound): boolean[] | null {
  const planes = garmentRegionPlanes(joints, corners, { bounds: [bound] });
  return planes && planes[0]!.map((value: bigint): boolean => value >= 0n);
}

test("a bound stands across the way between the middles of its joints", (): void => {
  const level: IBound = {
    type: "beyond",
    from: ["leftUpperLeg", "rightUpperLeg"],
    to: ["leftUpperArm", "rightUpperArm"],
    share: 0.5,
  };
  const face: number[] = [9, 1.25, 7, 0, 1.2499, 0, 0, 1.2501, 0];
  assert.deepEqual(within(face, level), [true, false, true]);
  assert.deepEqual(within(face, { ...level, type: "before" }), [true, true, false]);
});

test("a glove begins at a share of the forearm, whichever way the arm points", (): void => {
  const cuff: IBound = {
    type: "beyond", from: ["leftLowerArm"], to: ["leftHand"], share: 0.75,
  };
  assert.deepEqual(within([0.5, 0, 0, 0.53, 9, 0, 0.7, 0, 0], cuff), [false, true, true]);
});

test("a missing joint, an empty place and a way of no length bound nothing", (): void => {
  const face: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];
  const share: number = 0;
  assert.equal(within(face, { type: "beyond", from: ["head"], to: ["leftHand"], share }), null);
  assert.equal(within(face, { type: "beyond", from: [], to: ["leftHand"], share }), null);
  assert.equal(within(face, { type: "beyond", from: ["leftHand"], to: ["leftHand"], share }), null);
  assert.equal(garmentRegionPlanes(joints, face, { bounds: [] }), null);
});
