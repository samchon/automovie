import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanLimbGoalWorld } from "./prepareHumanLimbGoalWorld";

/** Rounding of a rigid transform, metres. */
const ROUNDING: number = 1e-12;

function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return Math.abs(a.x - b.x) <= ROUNDING && Math.abs(a.y - b.y) <= ROUNDING && Math.abs(a.z - b.z) <= ROUNDING;
}

function segment(z: number): IAutoMovieMotionHumanColliders.IPlaced {
  return {
    bone: "head",
    pose: { position: { x: 0, y: 0, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    shapes: [],
  };
}

// Legacy test_motions_posture_limb_goal_world 1-3: the chest posed at
// (0, 1.3, 0) turned 90 degrees about +Y, so a local p reads P + R p.
describe("prepareHumanLimbGoalWorld", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const pose: IAutoMoviePose = { skeleton: body.skeleton.id, root: null, joints: [] };
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
  function read(): IAutoMovieResolvedBones {
    const bones: (IAutoMovieResolvedBone | undefined)[] = [];
    bones[AutoMovieEngineBoneIndex.chest] = {
      bone: "chest",
      localRotation: turn,
      worldPosition: { x: 0, y: 1.3, z: 0 },
      worldRotation: turn,
    };
    return bones;
  }
  const goal: IAutoMovieHumanLimbGoal = {
    point: { x: 0.1, y: 0, z: 0.2 },
    bend: { x: 0, y: 0.1, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    on: "chest",
    clear: [segment(5)],
    clearanceOn: { clear: [segment(0.3)], rests: [] },
  };
  const place = prepareHumanLimbGoalWorld(body, "leftArm");

  test("carries the point, bend and rotation by the bone's posed frame and drops the attachment", () => {
    const world: IAutoMovieHumanLimbGoal = place(pose, goal, read);
    assert.ok(near(world.point, { x: 0.2, y: 1.3, z: -0.1 }));
    assert.ok(near(world.bend, { x: 0, y: 1.4, z: 0 }));
    const q: IAutoMovieQuaternion = world.rotation!;
    assert.ok(Math.abs(q.x * turn.x + q.y * turn.y + q.z * turn.z + q.w * turn.w) > 1 - ROUNDING);
    assert.equal(world.on, undefined);
    assert.equal(world.clearanceOn, undefined);
  });

  test("places the own-bone colliders by the same frame after the world ones", () => {
    const world: IAutoMovieHumanLimbGoal = place(pose, goal, read);
    assert.equal(world.clear!.length, 2);
    assert.equal(world.clear![0]!.pose.position.z, 5);
    assert.ok(near(world.clear![1]!.pose.position, { x: 0.3, y: 1.3, z: 0 }));
    assert.equal(world.rests!.length, 0);
  });

  test("returns a goal on no bone as it is", () => {
    const free: IAutoMovieHumanLimbGoal = { point: goal.point, bend: goal.bend };
    assert.equal(place(pose, free, read), free);
  });

  test("refuses a goal on the limb's own chain or on a bone the reading lacks", () => {
    const free: IAutoMovieHumanLimbGoal = { point: goal.point, bend: goal.bend };
    assert.throws(() => place(pose, { ...free, on: "leftLowerArm" }, read), /its own chain/);
    assert.throws(() => place(pose, { ...free, on: "head" }, read), /rig lacks/);
  });
});
