import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareShoulderCorrectiveConfidence } from "./prepareShoulderCorrectiveConfidence";

test("shoulder confidence pools twists and follows only the matching clavicle", () => {
  const confidence = prepareShoulderCorrectiveConfidence(
    [
      "rightUpperArm", "rightUpperArmTwist1", "leftUpperArm", "rightShoulder",
      "leftShoulder", "chest", "spine", "rightLowerArm",
    ],
    [
      0, 1, 3, 5,
      2, 4, 6, 5,
      0, 1, 7, 4,
      2, 4, 7, 7,
      0, 1, 0, 1,
    ],
    [
      0.25, 0.25, 0.25, 0.25,
      0.5, 0.25, 0.125, 0.125,
      0.25, 0.25, 0.25, 0.25,
      0.25, 0.25, 0.5, 0,
      0.5, 0.5, 0, 0,
    ],
    4,
  );
  assert.equal(confidence(0), Math.exp(-2));
  assert.equal(confidence(1), confidence(0));
  assert.equal(confidence(2), 1);
  assert.equal(confidence(3), Math.exp(-0.5));
  assert.equal(confidence(4), 1);
});
