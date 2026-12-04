import type {
  AutoMovieMotionHumanChannelClaim,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { assert } from "../../../../../test/src/support/unit";

import { humanChannelClaims } from "./humanChannelClaims";
import { humanChannelCovers } from "./humanChannelCovers";
import { prepareHumanChannelMerge } from "./prepareHumanChannelMerge";

/** A goal at a height, planted or not. */
function goal(y: number, planted: boolean): IAutoMovieHumanLimbGoal {
  return {
    point: { x: 0.1, y, z: 0.2 },
    bend: { x: 0.1, y: y + 0.3, z: 0.5 },
    planted,
  };
}

/**
 * The base action: a walk mid-stride, its root moving, its left foot planted,
 * its arms swinging.
 */
const WALK: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 0.9, z: 1.2 },
  yaw: 10,
  pitch: 2,
  roll: 0,
  joints: {
    spine: [3, 0, 0],
    leftUpperLeg: [-10, 0, 0],
    rightUpperLeg: [20, 0, 0],
    leftUpperArm: [15, 0, 0],
    rightUpperArm: [-15, 0, 0],
    rightLowerArm: [10, 0, 0],
    rightIndexProximal: [5, 0, 0],
  },
  limbs: { leftLeg: goal(0.08, true), rightLeg: goal(0.2, false) },
};

/**
 * The overlay's own posture: written on a standing body, its right arm raised
 * for a wave and its fingers spread, its root and legs where it stood.
 */
const WAVE: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 0.92, z: 0 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: {
    spine: [0, 0, 0],
    leftUpperLeg: [0, 0, 0],
    rightUpperArm: [150, 20, 0],
    rightIndexProximal: [-10, 0, 0],
    leftUpperArm: [0, 0, 0],
  },
  limbs: { rightArm: goal(1.9, false), leftLeg: goal(0, true) },
};

export function test_motions_compose_channel_merge(): void {
  // 1. A one-hand wave.
  const waved: IAutoMovieMotionHumanPosture = prepareHumanChannelMerge(["rightArm", "rightHand"])(
    WALK,
    WAVE,
  );
  assert.ok(
    waved.joints.rightUpperArm === WAVE.joints.rightUpperArm &&
    waved.joints.rightIndexProximal === WAVE.joints.rightIndexProximal &&
    waved.limbs.rightArm === WAVE.limbs.rightArm &&
    waved.root === WALK.root &&
    waved.yaw === WALK.yaw &&
    waved.pitch === WALK.pitch &&
    waved.joints.spine === WALK.joints.spine &&
    waved.joints.leftUpperLeg === WALK.joints.leftUpperLeg &&
    waved.joints.rightUpperLeg === WALK.joints.rightUpperLeg &&
    waved.limbs.leftLeg === WALK.limbs.leftLeg &&
    waved.limbs.rightLeg === WALK.limbs.rightLeg &&
    waved.joints.leftUpperArm === WALK.joints.leftUpperArm,
    "the wave takes the right arm and keeps the walk's support",
  );

  // 2. A claimed joint the overlay does not set.
  assert.ok(waved.joints.rightLowerArm === undefined, "the unset forearm is cleared");

  // 3. A two-hand clap.
  const clapped: IAutoMovieMotionHumanPosture =
    prepareHumanChannelMerge(["leftArm", "rightArm"])(WALK, WAVE);
  assert.ok(
    clapped.joints.leftUpperArm === WAVE.joints.leftUpperArm &&
    clapped.joints.rightUpperArm === WAVE.joints.rightUpperArm &&
    clapped.joints.rightIndexProximal === WALK.joints.rightIndexProximal &&
    clapped.joints.leftUpperLeg === WALK.joints.leftUpperLeg &&
    clapped.limbs.leftLeg === WALK.limbs.leftLeg &&
    clapped.limbs.rightLeg === WALK.limbs.rightLeg &&
    clapped.root === WALK.root,
    "the clap takes both arms and keeps the legs",
  );

  // 4. One digit.
  const pointed: IAutoMovieMotionHumanPosture =
    prepareHumanChannelMerge(["rightIndex"])(WALK, WAVE);
  assert.ok(
    pointed.joints.rightIndexProximal === WAVE.joints.rightIndexProximal &&
    pointed.joints.rightUpperArm === WALK.joints.rightUpperArm &&
    pointed.limbs.rightArm === undefined,
    "a digit claim takes the digit alone",
  );

  // 5. Coverage.
  assert.ok(
    humanChannelCovers(["trunkTurn"], "spine") &&
    !humanChannelCovers(["trunkTurn"], "leftShoulder") &&
    humanChannelCovers(["leftHand"], "leftThumbDistal") &&
    !humanChannelCovers(["leftHand"], "leftLowerArm") &&
    humanChannelClaims(["rightHand"], "rightIndex"),
    "trunk turn and hand coverage",
  );

  const claims: AutoMovieMotionHumanChannelClaim[] = [
    "rightIndex",
    "trunkTurn",
  ];
  const prepared: ReturnType<typeof prepareHumanChannelMerge> =
    prepareHumanChannelMerge(claims);
  claims.push("leftLeg");
  const first: IAutoMovieMotionHumanPosture = prepared(WALK, WAVE);
  const second: IAutoMovieMotionHumanPosture = prepared(WAVE, WALK);
  const then: IAutoMovieMotionHumanPosture = prepared(WALK, {
    ...WAVE,
    joints: { ...WAVE.joints, upperChest: [10, 0, 0] },
  });
  assert.ok(
    first.joints.spine === WAVE.joints.spine &&
    second.joints.spine === WALK.joints.spine &&
    first.joints.leftUpperLeg === WALK.joints.leftUpperLeg &&
    first.joints.rightIndexProximal === WAVE.joints.rightIndexProximal &&
    then.joints.upperChest?.[0] === 10,
    "only copied claims own joints at each read",
  );
}
