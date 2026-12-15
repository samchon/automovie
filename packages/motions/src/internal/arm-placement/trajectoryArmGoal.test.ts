import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreBoneIndex } from "@automovie/core";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readPreparedHumanPlan } from "../action-preparation/readPreparedHumanPlan";
import { humanArmPlannedTogether } from "../arm-pose-planning/humanArmPlannedTogether";
import { HUMAN_ARM_PREPARATION_ABORT } from "../arm-pose-planning/HUMAN_ARM_PREPARATION_ABORT";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { syntheticHumanPlan } from "../test/motions/synthetic/syntheticHumanPlan";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { trajectoryArmGoal } from "./trajectoryArmGoal";

// Legacy test_motions_compose_arm_certificate 1-2: a fixed-clock arm route
// stops at its laid certificate.
describe("trajectoryArmGoal", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { rightUpperArm: [0, 30, 0], rightLowerArm: [30, 0, 0] },
    limbs: {},
  };
  const resolve = prepareResolveHumanPosture(body);
  const bones = preparePoseBones(body, ["rightLowerArm", "rightHand"]);
  const pose: IAutoMoviePose = resolve(standing).pose;
  const wrist: IAutoMovieVector3 = bones(pose)[AutoMovieCoreBoneIndex.rightHand]!.worldPosition;
  const elbow: IAutoMovieVector3 = bones(pose)[AutoMovieCoreBoneIndex.rightLowerArm]!.worldPosition;
  const join: number = 0.25;
  const end: number = 0.5;
  function handAt(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    return bones(resolve(posture).pose)[AutoMovieCoreBoneIndex.rightHand]!.worldPosition;
  }
  function trace(
    turn: number,
    findings: IAutoMovieMotionError[],
    carry?: IAutoMovieMotionHumanArmPlanned.ITogether,
  ): IAutoMovieMotionHumanActionPlan {
    return trajectoryArmGoal({
      context: { body, entry: { pose }, notice: (error) => findings.push(error) },
      side: "right",
      plan: {
        ...syntheticHumanPlan({ duration: end, posture: standing }),
        posture: (t: number): IAutoMovieMotionHumanPosture => {
          const flexion: number = (turn * Math.max(0, t - join)) / (end - join);
          const point: IAutoMovieVector3 =
            flexion === 0
              ? wrist
              : handAt({
                  ...standing,
                  joints: { ...standing.joints, rightLowerArm: [30 + flexion, 0, 0] },
                });
          return { ...standing, limbs: { rightArm: { point, bend: elbow } } };
        },
      },
      span: { start: 0, ready: 0, relax: join, end: join },
      transports: [{
        start: join, ready: join, relax: end, end,
        ...(carry === undefined ? {} : { together: carry }),
      }],
      certificateOnly: carry === undefined,
      pace: (): number => 0.02,
    });
  }

  test("holds a fixed wrist site across the join of two certified spans, in any read order", () => {
    const findings: IAutoMovieMotionError[] = [];
    const held: IAutoMovieMotionHumanActionPlan = trace(0, findings);
    const prepared: IAutoMovieMotionHumanActionPlan = requireMotionValue(readPreparedHumanPlan(held));
    assert.deepEqual(findings, []);
    for (const t of [0.4, 0, join, 0.125]) {
      const at: IAutoMovieVector3 = handAt(prepared.posture(t));
      assert.ok(Math.hypot(at.x - wrist.x, at.y - wrist.y, at.z - wrist.z) <= 1e-3);
    }
  });

  test("refuses the second span's clock where its site outruns the declared pace", () => {
    // Ten degrees of elbow flexion moves the wrist along the forearm's arc in
    // 0.25 s, beyond 20 mm/s.
    const findings: IAutoMovieMotionError[] = [];
    const moving: IAutoMovieMotionHumanActionPlan = trace(10, findings);
    const prepared: ReturnType<typeof readPreparedHumanPlan> = readPreparedHumanPlan(moving);
    assert.equal(prepared.success, false);
    findings.push(...prepared.errors);
    const refusal: IAutoMovieMotionError | undefined = findings.find(
      (error: IAutoMovieMotionError): boolean => error.severity === "error",
    );
    assert.deepEqual(
      [refusal?.kind, refusal?.axis, refusal?.value, refusal?.feasible],
      ["reach", "duration", end - join, null],
    );
    assert.ok(refusal!.reason.includes("m/s"));
  });

  test("hands a slow carry back to its own group after the stationary first span", () => {
    const aborts: unknown[] = [];
    const carry: ReturnType<typeof humanArmPlannedTogether> = humanArmPlannedTogether({
      warm: [],
      last: [],
      next: (): number => 1,
      [HUMAN_ARM_PREPARATION_ABORT](group: string, error: unknown, stretches?: boolean): void {
        assert.equal(group, "1:right");
        assert.equal(stretches, true);
        aborts.push(error);
      },
    }, true);
    const prepared: ReturnType<typeof readPreparedHumanPlan> =
      readPreparedHumanPlan(trace(10, [], carry));
    assert.equal(prepared.success, false);
    assert.equal(prepared.errors[0]!.axis, "duration");
    const limit: IAutoMovieMotionError["feasible"] = prepared.errors[0]!.feasible;
    assert.ok(limit?.kind === "range" && limit.minimum !== null && limit.minimum > end - join);
    assert.equal(aborts.length, 1);
    assert.equal(aborts[0], prepared.errors[0]);
    const saved: IAutoMovieMotionHumanArmPlanned.IWarm | undefined = carry.last?.[0];
    assert.ok(saved !== undefined && saved.group === "1:right");
    assert.ok(nclose(saved.span.start, join, 1e-12));
  });
});
