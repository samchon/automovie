import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreTransform,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanArmObservationSite } from "../arm-observation/prepareHumanArmObservationSite";
import { prepareRival } from "../body-kinematics/prepare-refit-human-posture/prepareRival";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { prepareHumanAttachmentBones } from "./prepareHumanAttachmentBones";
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
  const turn: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
  function read(): IAutoMovieResolvedBones {
    const bones: (IAutoMovieResolvedBone | undefined)[] = [];
    bones[AutoMovieCoreBoneIndex.chest] = {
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

  test("each consumer binds only the requested attachment and reads every changed pose", (): void => {
    type IRig = IAutoMovieSkeletonPoseResolution.IRig;
    type IDemand = IAutoMovieSkeletonPoseResolution.IBoneDemand;
    const names: AutoMovieHumanoidBone[][] = [];
    let maps: number = 0;
    function bind(this: IRig, requested: readonly AutoMovieHumanoidBone[]): IDemand {
      assert.equal(this, counted.poseResolution);
      names.push([...requested]);
      const demand: IDemand = body.poseResolution.prepareBones(requested);
      return {
        ...demand,
        map(current: IAutoMoviePose): IAutoMovieResolvedBones {
          ++maps;
          return demand.map(current);
        },
      };
    }
    const counted: IAutoMovieMotionHumanBody = {
      ...body, poseResolution: { ...body.poseResolution, prepareBones: bind },
    };
    const site: ReturnType<typeof prepareHumanArmObservationSite> =
      prepareHumanArmObservationSite(counted, { side: "left" });
    const rival: ReturnType<typeof prepareRival> = prepareRival(counted, "leftArm");
    const world: ReturnType<typeof prepareHumanLimbGoalWorld> =
      prepareHumanLimbGoalWorld(counted, "leftArm");
    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const free: IAutoMovieHumanLimbGoal = { point: zero, bend: zero };
    assert.equal(world(pose, free), free);
    assert.throws((): void => { world(pose, { ...free, on: "leftHand" }); }, /own chain/);
    assert.ok(near(world(pose, goal, read).point, { x: 0.2, y: 1.3, z: -0.1 }));
    assert.equal(names.length, 0);
    assert.equal(maps, 0);

    const current: IAutoMoviePose = { ...pose };
    const rest: IAutoMovieResolvedBones = body.poseResolution.resolveMap(pose);
    const target: IAutoMovieHumanLimbGoal = { ...free, on: "chest" };
    for (let i: number = 0; i < 64; ++i) {
      const on: AutoMovieHumanoidBone = i % 2 === 0 ? "chest" : "head";
      target.on = on;
      const x: number = (i % 5) / 8;
      current.root = AutoMovieCoreTransform.of({ ...zero, x }, AutoMovieCoreQuaternion.identity());
      const origin: IAutoMovieVector3 = rest[AutoMovieCoreBoneIndex[on]]!.worldPosition;
      const expected: IAutoMovieVector3 = { ...origin, x: origin.x + x };
      const observed: IAutoMovieVector3 = site(current, target).point;
      assert.ok(near(observed, expected));
      observed.x = 99;
      assert.ok(near(rival(current, target), expected));
      assert.equal(maps, 2 * (i + 1));
      assert.equal(names.length, i === 0 ? 2 : 4);
    }
    assert.deepEqual(names, [["chest"], ["chest"], ["head"], ["head"]]);
    counted.poseResolution = { ...counted.poseResolution };
    site(current, target);
    assert.equal(names.length, 5);
    counted.poseResolution.prepareBones = function (this: IRig, requested: readonly AutoMovieHumanoidBone[]): IDemand {
      return bind.call(this, requested);
    };
    site(current, target);
    site(current, target);
    assert.equal(names.length, 6);
    assert.equal(maps, 131);
    const extend: ReturnType<typeof prepareHumanAttachmentBones> =
      prepareHumanAttachmentBones(counted, ["hips", "spine"]);
    for (const bone of ["chest", "head", "head", "chest"] as const) {
      const bones: IAutoMovieResolvedBones = extend(pose, bone);
      const index: number = AutoMovieCoreBoneIndex[bone];
      assert.ok(near(bones[index]!.worldPosition, rest[index]!.worldPosition));
      assert.ok(bones[AutoMovieCoreBoneIndex.hips]);
    }
    assert.deepEqual(names.slice(6), [["hips", "spine", "chest"], ["hips", "spine", "head"]]);
    assert.equal(maps, 135);
  });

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
