import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanArmPhraseSwing } from "./humanArmPhraseSwing";

describe("humanArmPhraseSwing", () => {
  test("writes shoulder and elbow angles on the named arm channel and clears only that arm's limb goal", () => {
    const base: IAutoMovieMotionHumanPosture = {
      root: { x: 0, y: 1, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: { head: [5, 0, 0] },
      limbs: {
        leftArm: {
          point: { x: 0.2, y: 1, z: 0.3 },
          bend: { x: 0.3, y: 0.9, z: 0.1 },
        },
        rightArm: {
          point: { x: -0.2, y: 1, z: 0.3 },
          bend: { x: -0.3, y: 0.9, z: 0.1 },
        },
      },
    };

    const leftPrim = humanArmPhraseSwing("left", 0.1, 0.9, (_p, t) => ({
      upper: [20 * t, 5, 0],
      elbow: 30 * t,
    }));
    assert.deepEqual(leftPrim.channels, ["leftArm"]);
    assert.equal(leftPrim.start, 0.1);
    assert.equal(leftPrim.end, 0.9);
    const leftOut = leftPrim.write(base, 0.5);
    assert.deepEqual(leftOut.joints.leftUpperArm, [10, 5, 0]);
    assert.deepEqual(leftOut.joints.leftLowerArm, [15, 0, 0]);
    assert.deepEqual(leftOut.joints.head, [5, 0, 0]);
    assert.equal("leftArm" in leftOut.limbs, false);
    assert.equal(leftOut.limbs.rightArm, base.limbs.rightArm);

    const rightPrim = humanArmPhraseSwing("right", 0, 1, () => ({
      upper: [-15, 0, 4],
      elbow: 25,
    }));
    assert.deepEqual(rightPrim.channels, ["rightArm"]);
    const rightOut = rightPrim.write(base, 0.25);
    assert.deepEqual(rightOut.joints.rightUpperArm, [-15, 0, 4]);
    assert.deepEqual(rightOut.joints.rightLowerArm, [25, 0, 0]);
    assert.equal("rightArm" in rightOut.limbs, false);
    assert.equal(rightOut.limbs.leftArm, base.limbs.leftArm);
  });
});
