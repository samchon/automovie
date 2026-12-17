import assert from "node:assert/strict";
import { queryObjects } from "node:v8";
import { test } from "vitest";
import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePosedHumanArmClearance } from "../arm-clearance/preparePosedHumanArmClearance";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { HUMAN_ARM_PREPARATION_ABORT } from "./HUMAN_ARM_PREPARATION_ABORT";
import type { IHumanArmPlannedRefusal } from "./IHumanArmPlannedRefusal";
import { humanArmPlannedPlanned } from "./humanArmPlannedPlanned";

test("hands the original pace refusal to a slower retry when the other goal is unreachable", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture =
    prepareStandPosture(body)({ x: 0, y: 0, z: 0 }, 0);
  const pose: IAutoMoviePose = prepareResolveHumanPosture(body)(standing).pose;
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(pose);
  const wrist: IAutoMovieVector3 = bones[AutoMovieCoreBoneIndex.rightHand]!.worldPosition;
  const elbow: IAutoMovieVector3 = bones[AutoMovieCoreBoneIndex.rightLowerArm]!.worldPosition;
  const target: IAutoMovieHumanLimbGoal = {
    point: { x: wrist.x, y: wrist.y + 0.15, z: wrist.z + 0.2 },
    bend: { x: elbow.x - 0.1, y: elbow.y, z: elbow.z - 0.1 },
  };
  const last: IAutoMovieMotionHumanArmPlanned.IWarm[] = [];
  const refusal: IHumanArmPlannedRefusal = {};
  const aborts: unknown[] = [];
  let solves: number = 0;
  let alternative: boolean = false;
  const family: IAutoMovieHumanLimbGoal.IReadFamily = {
    key: "right",
    owner: {},
    axes: [{ values: [0, 1], unit: "turn" }],
    at: ([choice]: readonly number[]): IAutoMovieHumanLimbGoal => {
      if (choice === 0) return target;
      alternative = true;
      assert.equal(last.length, 0);
      assert.equal(aborts.length, 0);
      assert.equal(refusal.group, undefined);
      return { ...target, reach: "exact", point: { ...target.point, z: 2 } };
    },
  };
  const span: IAutoMovieMotionHumanArmPlanned.ISpan = { start: 0, ready: 1, relax: 1, end: 1 };
  // A 25 cm displacement cannot fit in one second at 1 cm/s.
  const result: ReturnType<typeof humanArmPlannedPlanned> = humanArmPlannedPlanned(
    body, span, [{
      side: "right",
      rest: prepareHumanArmAnglesAngles("right")(pose),
      goal: (): IAutoMovieHumanLimbGoal => ({ ...target, family }),
      weight: (t: number): number => t,
    }],
    (): IAutoMovieMotionHumanPosture => standing,
    {
      ordinal: 3,
      stretches: true,
      get warm(): readonly IAutoMovieMotionHumanArmPlanned.IWarm[] {
        ++solves;
        return [];
      },
      last,
      [HUMAN_ARM_PREPARATION_ABORT](group: string, error: unknown, stretches?: boolean): void {
        assert.equal(group, "3:right");
        assert.equal(stretches, true);
        assert.equal(alternative, true);
        aborts.push(error);
      },
    },
    (): number => 0.01, false, undefined, refusal,
  );
  assert.equal(result.success, false);
  assert.equal(result.errors[0]!.axis, "duration");
  assert.equal(solves, 1);
  assert.equal(aborts.length, 1);
  assert.equal(aborts[0], result.errors[0]);
  assert.equal(refusal.group, "3:right");
  assert.equal(refusal.error, result.errors[0]);
  assert.equal(last.length, 1);
  assert.equal(last[0]!.group, refusal.group);
  assert.equal(last[0]!.span, span);
  assert.ok(last[0]!.state.times.length >= 2);

  // The next clock still cannot cover 25 cm at 1 cm/s. A clear layout
  // decides the pace refusal before any earlier spline is needed.
  const earlier: IAutoMovieMotionHumanArmPlanned.IWarm = last[0]!;
  let reads: number = 0;
  const retry: IAutoMovieMotionHumanArmPlanned.ISpan = { start: 0, ready: 1.25, relax: 1.25, end: 1.25 };
  const outcome: ReturnType<typeof humanArmPlannedPlanned> = humanArmPlannedPlanned(
    body, retry, [{
      side: "right",
      rest: prepareHumanArmAnglesAngles("right")(pose),
      goal: (): IAutoMovieHumanLimbGoal => target,
      weight: (t: number): number => t / retry.ready,
    }],
    (): IAutoMovieMotionHumanPosture => standing,
    {
      ordinal: 3,
      stretches: true,
      warm: [{
        group: earlier.group, span: earlier.span,
        get state(): IAutoMovieMotionHumanArmTrajectory.IState {
          ++reads;
          return earlier.state;
        },
      }],
      last,
    },
    (): number => 0.01,
  );
  assert.ok(!outcome.success);
  assert.equal(outcome.errors[0]!.axis, "duration");
  assert.equal(last[0]!.span, retry);
  assert.equal(reads, 0);
});

for (const side of ["left", "right"] as const)
  test(`rejects the distant ${side} goal before fitting the reachable wrist once`, async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const standing: IAutoMovieMotionHumanPosture =
      prepareStandPosture(body)({ x: 0, y: 0, z: 0 }, 0);
    const pose: IAutoMoviePose = prepareResolveHumanPosture(body)(standing).pose;
    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(pose);
    const wrist: IAutoMovieVector3 = bones[AutoMovieCoreBoneIndex[`${side}Hand`]]!.worldPosition;
    const elbow: IAutoMovieVector3 = bones[AutoMovieCoreBoneIndex[`${side}LowerArm`]]!.worldPosition;
    const target: IAutoMovieHumanLimbGoal = {
      point: { x: wrist.x, y: wrist.y + 0.15, z: wrist.z + 0.2 },
      bend: { x: elbow.x + (side === "left" ? 0.1 : -0.1), y: elbow.y, z: elbow.z - 0.1 },
    };
    // Both sides solve in the right arm's frame. Each projection reads
    // the resting pose once with the opposite arm already placed.
    let projections: number = 0;
    const [alone, beside]: IAutoMovieMotionHumanBody["reads"]["rightArm"] = body.reads.rightArm;
    const measured: IAutoMovieMotionHumanBody = {
      ...body,
      reads: {
        ...body.reads,
        rightArm: [alone, {
          ...beside,
          demand: {
            ...beside.demand,
            map(source: IAutoMoviePose): IAutoMovieResolvedBones {
              ++projections;
              return beside.demand.map(source);
            },
          },
        }],
      },
    };
    const family: IAutoMovieHumanLimbGoal.IReadFamily = {
      key: side,
      owner: {},
      axes: [{ values: [0, 1], unit: "turn" }],
      at: ([choice]: readonly number[]): IAutoMovieHumanLimbGoal =>
        choice === 0
          ? { ...target, reach: "exact", point: { ...target.point, z: 2 } }
          : { ...target },
    };
    const span: IAutoMovieMotionHumanArmPlanned.ISpan = { start: 0, ready: 1, relax: 1, end: 1 };
    const carry: IAutoMovieMotionHumanArmPlanned.IPlanned = {
      side,
      rest: prepareHumanArmAnglesAngles(side)(pose),
      goal: (): IAutoMovieHumanLimbGoal => ({ ...target, family }),
      weight: (t: number): number => t,
    };
    // Count only this plan's temporary postures, with the selected reader
    // still live. A wrapper closing over the trial retains every one.
    class Placement {}
    let reads: number = 0;
    const play: IAutoMovieMotionHumanArmTrajectory.Played = requireMotionValue(
      humanArmPlannedPlanned(measured, span, [carry], (): IAutoMovieMotionHumanPosture => {
        ++reads;
        return Object.assign(new Placement(), standing);
      }),
    )[0]!;
    assert.ok(reads > 0);
    await new Promise<void>((resolve) => setImmediate(resolve));
    assert.equal(queryObjects(Placement, { format: "count" }), 0);
    assert.equal(play.choice?.values[0], 1);
    const place: ReturnType<typeof preparePosedHumanArmClearance> = preparePosedHumanArmClearance(side);
    for (const t of [1, 0, 1]) {
      const arm: IAutoMoviePose = place(pose, play(t));
      const hand: IAutoMovieVector3 = body.poseResolution.resolveMap(arm)[AutoMovieCoreBoneIndex[`${side}Hand`]]!.worldPosition;
      const errorMm: number = 1000 * AutoMovieCoreVector3.distance(hand, t === 0 ? wrist : target.point);
      assert.ok(errorMm <= HUMAN_ARM_TRAJECTORY_TOLERANCE);
    }
    assert.equal(projections, 1);
  });
