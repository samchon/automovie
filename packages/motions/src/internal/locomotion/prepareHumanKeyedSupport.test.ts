import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanConditioning,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanMat,
  AutoMovieMotionHumanStretching,
} from "../../index";
import { MAT_POSES } from "../exercise-floor/MAT_POSES";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { humanBearingPlane } from "../collider-placement/humanBearingPlane";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";

describe("prepareHumanKeyedSupport fixed-cycle reuse, self-contacts, and forearm leans", () => {
  test("reuses repeated burpee cycles, resolves quadriceps self-contact, and admits balanced counter forearm lean", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

    // 1. Two-rep burpee reuses fixed-contact cycle keys across repetitions.
    const at = (x: number, z: number): IAutoMovieMotionFrameTarget => ({
      type: "surface",
      under: { x, y: 0, z },
    });
    const burpee: IAutoMovieMotionHumanConditioning.IBurpee = {
      count: 2,
      palms: { left: at(0.21, 0.51), right: at(-0.21, 0.51) },
      toes: { left: at(0.13, -0.96), right: at(-0.13, -0.96) },
      floor: at(0, 0.24),
      footLift: 0.08,
      crouch: MAT_POSES.crouch,
      plank: MAT_POSES.plank,
      bottom: MAT_POSES.bottom,
      timing: {
        enter: 0.45, stretch: 0.30, lower: 0.25, hold: 0.12, press: 0.25,
        tuck: 0.30, drive: 0.25, fly: 0.24, absorb: 0.18, return: 0.21,
      },
    };
    const burpeePlan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanMat.burpee(motionActionContext(body, burpee)),
    );
    const readBurpee = AutoMovieMotionHumanEvaluator.prepareRead(body, burpeePlan);
    const chest1: number = burpeePlan.events.find((e) => e.name === "chest1")!.time;
    const chest2: number = burpeePlan.events.find((e) => e.name === "chest2")!.time;
    const palms1: number = burpeePlan.events.find((e) => e.name === "palms1")!.time;
    const plank1: number = burpeePlan.events.find((e) => e.name === "plank1")!.time;
    assert.ok(
      AutoMovieEngineVector3.distance(
        readBurpee(chest1, [], undefined).root,
        readBurpee(chest2, [], undefined).root,
      ) <= AutoMovieEngineFilmTolerance.REFINEMENT,
      "repeated burpee chest-down keys must coincide",
    );
    const resolve = prepareResolveHumanPosture(body);
    const frames = preparePoseBones(body);
    const leftPalm = humanBearingPlane(body, body.surfaces.regions.palmLeft);
    const rightPalm = humanBearingPlane(body, body.surfaces.regions.palmRight);
    for (const sampleTime of [palms1, plank1, chest1]) {
      const samplePosture = readBurpee(sampleTime, [], undefined);
      const sampleBones = frames(resolve(samplePosture).pose);
      for (const [surface, target] of [
        [leftPalm, { x: 0.21, y: 0, z: 0.51 }],
        [rightPalm, { x: -0.21, y: 0, z: 0.51 }],
      ] as const) {
        const bone = sampleBones[AutoMovieEngineBoneIndex[surface.bone]]!;
        const palmWorld = AutoMovieEngineVector3.add(
          bone.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, surface.point),
        );
        assert.ok(
          AutoMovieEngineVector3.distance(palmWorld, target) <= AutoMovieEngineFilmTolerance.SITE,
          `${surface.bone} must stay on its floor anchor at ${sampleTime} s`,
        );
      }
    }
    const forwardPlank = { ...readBurpee(plank1, [], undefined).root };
    readBurpee(chest2, [], undefined);
    readBurpee(palms1, [], undefined);
    assert.deepEqual(readBurpee(plank1, [], undefined).root, forwardPlank);

    // 1b. Burpee poses omitting finger joints default to flat floor-bearing palms.
    const stripFingers = (pose: typeof MAT_POSES.crouch): typeof MAT_POSES.crouch => ({
      ...pose,
      joints: Object.fromEntries(
        Object.entries(pose.joints).filter(
          ([bone]) => !/(Thumb|Index|Middle|Ring|Little)/.test(bone),
        ),
      ),
    });
    const bareBurpee: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanMat.burpee(motionActionContext(body, {
        ...burpee,
        count: 1,
        crouch: stripFingers(MAT_POSES.crouch),
        plank: stripFingers(MAT_POSES.plank),
        bottom: stripFingers(MAT_POSES.bottom),
      })),
    );
    assert.ok(bareBurpee.end > 0, "burpee with omitted finger joints must prepare");

    // 2. Quadriceps stretch resolves self-contact on both sides.
    for (const side of ["left", "right"] as const) {
      const quadPlan: IAutoMovieMotionHumanPrepared = requireMotionValue(
        AutoMovieMotionHumanStretching.stretch(
          motionActionContext(body, { kind: "quadriceps", side, hold: 1.5 }),
        ),
      );
      assert.ok(quadPlan.end > 1.5, `${side} quadriceps stretch must prepare`);
    }

    // 3. Standing forearm lean onto a counter prepares with deterministic reverse reads.
    const flat: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const counter: IAutoMovieMotionHumanProp = {
      subject: "counter",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: flat },
      points: {},
      fixed: true,
      affordances: [{
        id: "rest",
        kind: "surface",
        frame: {
          translation: { x: 0.22, y: 1.04, z: 0.29 },
          rotation: flat,
          scale: { x: 1, y: 1, z: 1 },
        },
        extent: null,
      }],
    };
    const leanPlan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanEveryday.leanOn(
        motionActionContext(
          body,
          {
            effector: { type: "forearm", side: "left" },
            target: { type: "site", entity: "counter", site: "rest" },
            angle: 15,
            approach: 0.75,
            hold: 1.25,
            recovery: 1,
          },
          { props: [counter] },
        ),
      ),
    );
    const readLean = AutoMovieMotionHumanEvaluator.prepareRead(body, leanPlan);
    const forwardMid = { ...readLean(1.25, [], undefined).root };
    readLean(2.5, [], undefined);
    readLean(0.25, [], undefined);
    assert.deepEqual(readLean(1.25, [], undefined).root, forwardMid);
  });
});
