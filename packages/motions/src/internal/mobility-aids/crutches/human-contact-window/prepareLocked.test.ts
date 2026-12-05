import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { prepareLocked } from "./prepareLocked";

const planted: IAutoMovieHumanLimbGoal = {
  point: { x: 1, y: 0, z: 0 },
  bend: { x: 1, y: 1, z: 0 },
  planted: true,
};
const lock = prepareLocked(
  {
    windows: [],
    offsets: {
      leftFoot: [
        { x: 0, y: 0, z: 0 },
        { x: 0.25, y: 0.5, z: 0.75 },
      ],
      rightFoot: [
        { x: 0, y: 0, z: 0 },
        { x: 1, y: 1, z: 1 },
      ],
    },
  },
  1 / 60,
);

/** A posture with the given leg goals. */
function posture(limbs: IAutoMovieMotionHumanPosture["limbs"]): IAutoMovieMotionHumanPosture {
  return { root: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, roll: 0, joints: {}, limbs };
}

test("moves a world leg goal's point and bend by the offset read linearly between samples", () => {
  const sampled = lock(posture({ leftLeg: planted }), 1 / 120);
  assert.deepEqual(sampled.limbs.leftLeg, {
    point: { x: 1.125, y: 0.25, z: 0.375 },
    bend: { x: 1.125, y: 1.25, z: 0.375 },
    planted: true,
  });
});

test("leaves a goal on a body part, an absent leg and the given posture untouched", () => {
  const onHips: IAutoMovieHumanLimbGoal = { ...planted, on: "hips" };
  const given = posture({ leftLeg: planted, rightLeg: onHips });
  const sampled = lock(given, 1 / 120);
  assert.equal(sampled.limbs.rightLeg, onHips);
  assert.equal(given.limbs.leftLeg, planted);
  assert.equal("rightLeg" in lock(posture({ leftLeg: planted }), 0).limbs, false);
});
