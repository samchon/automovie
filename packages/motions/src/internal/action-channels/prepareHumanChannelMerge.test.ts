import type {
  AutoMovieMotionHumanChannelClaim,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { prepareHumanChannelMerge } from "./prepareHumanChannelMerge";

test("merges only the reserved channels and retains the base support", () => {
  function goal(y: number, planted: boolean): IAutoMovieHumanLimbGoal {
    return {
      point: { x: 0.1, y, z: 0.2 },
      bend: { x: 0.1, y: y + 0.3, z: 0.5 },
      planted,
    };
  }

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

  assert.ok(
    waved.joints.rightLowerArm === undefined,
    "the unset forearm is cleared",
  );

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

  const pointed: IAutoMovieMotionHumanPosture =
    prepareHumanChannelMerge(["rightIndex"])(WALK, WAVE);
  assert.ok(
    pointed.joints.rightIndexProximal === WAVE.joints.rightIndexProximal &&
    pointed.joints.rightUpperArm === WALK.joints.rightUpperArm &&
    pointed.limbs.rightArm === undefined,
    "a digit claim takes the digit alone",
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
});

test("moves the root's place, heading and rotation with the root and the tilt and compression with the trunk", () => {
  const base: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 1, z: 0 },
    yaw: 10,
    pitch: 1,
    roll: 2,
    joints: { hips: [1, 0, 0], head: [2, 0, 0] },
    limbs: {},
    compression: 0.1,
  };
  const written: IAutoMovieMotionHumanPosture = {
    root: { x: 1, y: 0.9, z: 0 },
    yaw: 20,
    pitch: 3,
    roll: 4,
    joints: { head: [5, 0, 0], hips: [6, 0, 0] },
    limbs: {},
    rotation: { about: { x: 0, y: 0, z: 0 }, turn: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const rooted: IAutoMovieMotionHumanPosture = prepareHumanChannelMerge(["root"])(base, written);
  assert.deepEqual(
    [rooted.root, rooted.yaw, rooted.rotation, rooted.pitch, rooted.roll, rooted.compression],
    [written.root, 20, written.rotation, 1, 2, 0.1],
  );
  // The hips are the trunk's joint, not the root's.
  assert.equal(rooted.joints.hips, base.joints.hips);
  const leaned: IAutoMovieMotionHumanPosture = prepareHumanChannelMerge(["trunk"])(base, written);
  assert.deepEqual(
    [leaned.root, leaned.yaw, leaned.pitch, leaned.roll, "rotation" in leaned, "compression" in leaned],
    [base.root, 10, 3, 4, false, false],
  );
  // The base's unclaimed joints come first, in their own order, then the
  // written claimed ones.
  assert.deepEqual(Object.keys(leaned.joints), ["head", "hips"]);
  assert.equal(leaned.joints.hips, written.joints.hips);
});
