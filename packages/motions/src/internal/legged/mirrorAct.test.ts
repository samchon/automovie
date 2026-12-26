import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAnimalAct } from "./IAnimalAct";
import { mirrorAct } from "./mirrorAct";

const ACT: IAnimalAct = {
  over: ["leftFore", "rightFore"],
  stands: { leftFore: [{ to: "lifts" }, { from: "sets", at: { x: 0.1, z: 0.2 }, turn: 30 }] },
  rests: [{ site: "leftHip", from: "lifts" }],
  swings: { joints: { "neck.twist": 25, "jaw.flexion": 8, "tail.abduction": 20, "leftEar.y": 15 }, period: 0.5, ramp: 0.25 },
  beats: [
    { name: "lifts", arrives: 0.5, trunk: { x: -0.06, y: null, yaw: 10, pitch: 5, roll: 3 }, raised: { leftFore: { x: 0.3, y: 0.35 } }, tucked: { leftHind: { x: 0.1, y: 0.2 } }, bends: { "neck.y": 50, "neck.x": 20, "leftEar.y": 15 } },
    { name: "sets", arrives: 0.5 },
  ],
};

test("an act to the other side swaps the sides and turns the other way", (): void => {
  assert.deepEqual(mirrorAct(ACT), {
    over: ["rightFore", "leftFore"],
    stands: { rightFore: [{ to: "lifts" }, { from: "sets", at: { x: -0.1, z: 0.2 }, turn: -30 }] },
    rests: [{ site: "rightHip", from: "lifts" }],
    swings: { joints: { "neck.twist": -25, "jaw.flexion": 8, "tail.abduction": -20, "rightEar.y": 15 }, period: 0.5, ramp: 0.25 },
    beats: [
      { name: "lifts", arrives: 0.5, trunk: { x: 0.06, y: null, yaw: -10, pitch: 5, roll: -3 }, raised: { rightFore: { x: -0.3, y: 0.35 } }, tucked: { rightHind: { x: -0.1, y: 0.2 } }, bends: { "neck.y": -50, "neck.x": 20, "rightEar.y": 15 } },
      { name: "sets", arrives: 0.5 },
    ],
  });
  assert.deepEqual(mirrorAct(mirrorAct(ACT)), ACT);
});
