import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAnimalAct } from "./IAnimalAct";
import { mirrorAct } from "./mirrorAct";

const ACT: IAnimalAct = {
  over: 0.45,
  stands: { leftFore: [{ to: "lifts" }, { from: "sets", at: { x: 0.1, z: 0.2 } }] },
  rests: [{ site: "leftHip", from: "lifts" }],
  beats: [
    { name: "lifts", arrives: 0.5, trunk: { x: -0.06, y: -0.02, yaw: 10, pitch: 5, roll: 3 }, raised: { leftFore: { x: 0.3, y: 0.35 } }, bends: { "neck.y": 50, "neck.x": 20, "leftEar.y": 15 } },
    { name: "sets", arrives: 0.5 },
  ],
};

test("an act to the other side swaps the sides and turns the other way", (): void => {
  assert.deepEqual(mirrorAct(ACT), {
    over: 0.45,
    stands: { rightFore: [{ to: "lifts" }, { from: "sets", at: { x: -0.1, z: 0.2 } }] },
    rests: [{ site: "rightHip", from: "lifts" }],
    beats: [
      { name: "lifts", arrives: 0.5, trunk: { x: 0.06, y: -0.02, yaw: -10, pitch: 5, roll: -3 }, raised: { rightFore: { x: -0.3, y: 0.35 } }, bends: { "neck.y": -50, "neck.x": 20, "rightEar.y": 15 } },
      { name: "sets", arrives: 0.5 },
    ],
  });
  assert.deepEqual(mirrorAct(mirrorAct(ACT)), ACT);
});
