import type { IAutoMovieAngleRange } from "@automovie/interface";

import { createTestBody } from "./createTestBody";
import type { ITestBody } from "./ITestBody";
import { TEST_BODY_SLOTS } from "./TEST_BODY_SLOTS";

const ANY: IAutoMovieAngleRange = { min: -180, max: 180 };

const JOINTS: readonly (readonly [name: string, parent: string | null, x: number, y: number, z: number])[] = [
  ["pelvis", null, 0, 1.3, -0.6],
  ["dock", "pelvis", 0, 0, -0.1],
  ["tail", "dock", 0, -0.4, -0.3],
  ["leftHip", "pelvis", 0.15, -0.1, 0],
  ["leftStifle", "leftHip", 0, -0.4, 0.3],
  ["leftHock", "leftStifle", 0, -0.3, -0.4],
  ["leftHindHoof", "leftHock", 0, -0.5, 0],
  ["rightHip", "pelvis", -0.15, -0.1, 0],
  ["rightStifle", "rightHip", 0, -0.4, 0.3],
  ["rightHock", "rightStifle", 0, -0.3, -0.4],
  ["rightHindHoof", "rightHock", 0, -0.5, 0],
  ["withers", "pelvis", 0, 0.1, 1.2],
  ["leftElbow", "withers", 0.15, -0.5, 0.1],
  ["leftKnee", "leftElbow", 0, -0.4, 0],
  ["leftForeHoof", "leftKnee", 0, -0.5, 0],
  ["rightElbow", "withers", -0.15, -0.5, 0.1],
  ["rightKnee", "rightElbow", 0, -0.4, 0],
  ["rightForeHoof", "rightKnee", 0, -0.5, 0],
  ["neckBase", "withers", 0, 0.1, 0.1],
  ["poll", "neckBase", 0, 0.4, 0.3],
  ["muzzle", "poll", 0, -0.3, 0.4],
];

/**
 * A horse on four legs, facing +Z, its hooves on the ground.
 *
 * It has no arm and no upright trunk, and a tail. Every slanted length is the
 * long side of a triangle of 3, 4 and 5 tenths of a metre. A joint turns freely,
 * because the test asks for places, not for the ranges of a real horse.
 */
export const TEST_HORSE: ITestBody = createTestBody(
  "horse",
  JOINTS.map(([name, parent, x, y, z], index) => ({
    name, parent, at: [x, y, z],
    constraint: { flexion: ANY, abduction: ANY, twist: ANY },
    slot: TEST_BODY_SLOTS[index]!,
  })),
  [
    ["pelvis"],
    ["dock", "tail"],
    ["leftHip", "leftStifle", "leftHock", "leftHindHoof"],
    ["rightHip", "rightStifle", "rightHock", "rightHindHoof"],
    ["withers"],
    ["leftElbow", "leftKnee", "leftForeHoof"],
    ["rightElbow", "rightKnee", "rightForeHoof"],
    ["neckBase", "poll", "muzzle"],
  ],
);
