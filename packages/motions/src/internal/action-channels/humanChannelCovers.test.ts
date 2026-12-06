import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannelClaim,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { humanChannelCovers } from "./humanChannelCovers";

/** Whether each bone's joint is covered by the claims. */
function covered(
  claims: readonly AutoMovieMotionHumanChannelClaim[],
  bones: readonly AutoMovieHumanoidBone[],
): boolean[] {
  return bones.map((bone: AutoMovieHumanoidBone): boolean =>
    humanChannelCovers(claims, bone),
  );
}

test("covers the bones of a claimed channel and no others", () => {
  assert.deepEqual(
    covered(["leftArm", "head"], ["leftUpperArm", "leftHand", "neck", "leftEye", "rightUpperArm", "leftThumbProximal", "spine"]),
    [true, true, true, true, false, false, false],
  );
});

test("turns only the spine, chest and upper chest for a trunk turn", () => {
  assert.deepEqual(
    covered(["trunkTurn"], ["spine", "chest", "upperChest", "hips", "leftShoulder", "neck"]),
    [true, true, true, false, false, false],
  );
  // The whole trunk covers what the turn leaves.
  assert.deepEqual(
    covered(["trunk"], ["hips", "leftShoulder", "spine"]),
    [true, true, true],
  );
});

test("covers a claimed digit's bones and a claimed hand's fingers", () => {
  assert.deepEqual(
    covered(["rightIndex"], ["rightIndexProximal", "rightIndexDistal", "rightMiddleProximal", "leftIndexProximal", "rightHand"]),
    [true, true, false, false, false],
  );
  assert.deepEqual(
    covered(["leftHand"], ["leftThumbMetacarpal", "leftLittleDistal", "leftHand", "rightThumbDistal"]),
    [true, true, false, false],
  );
});
