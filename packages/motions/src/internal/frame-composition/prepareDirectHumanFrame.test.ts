import { nclose } from "@automovie/config";
import { AutoMovieCoreBoneIndex } from "@automovie/core";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieClampPose,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMoviePose,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanGait,
} from "../../index";

import { motionHumanBody } from "../test/human/motionHumanBody";
import { preparedCurve } from "../test/motions/preparedCurve";
import { preparedMotion } from "../test/motions/preparedMotion";
import { HumanPerformanceState } from "../performance-state/HumanPerformanceState";
import { prepareHumanDisplayedPerformer } from "../performance-playback/prepareHumanDisplayedPerformer";
import { prepareHumanPlaybackFrame } from "../performance-playback/prepareHumanPlaybackFrame";
import { prepareDirectHumanFrame } from "./prepareDirectHumanFrame";
import { preparePosedHumanFrame } from "./preparePosedHumanFrame";
import { prepareProjectedHumanFrame } from "./prepareProjectedHumanFrame";
import { prepareReadSettledHumanPose } from "./prepareReadSettledHumanPose";

const SIX: readonly AutoMovieHumanoidBone[] = [
  "hips",
  "head",
  "leftHand",
  "rightHand",
  "leftFoot",
  "rightFoot",
];

function samePose(a: IAutoMoviePose, b: IAutoMoviePose): boolean {
  if (a.skeleton !== b.skeleton) return false;
  if (a.root === null || b.root === null) return a.root === b.root;
  if (
    !Object.is(a.root.translation.x, b.root.translation.x) ||
    !Object.is(a.root.translation.y, b.root.translation.y) ||
    !Object.is(a.root.translation.z, b.root.translation.z) ||
    !Object.is(a.root.rotation.x, b.root.rotation.x) ||
    !Object.is(a.root.rotation.y, b.root.rotation.y) ||
    !Object.is(a.root.rotation.z, b.root.rotation.z) ||
    !Object.is(a.root.rotation.w, b.root.rotation.w)
  )
    return false;
  if (a.joints.length !== b.joints.length) return false;
  for (let i: number = 0; i < a.joints.length; ++i) {
    const ja: IAutoMovieJointPose = a.joints[i]!;
    const jb: IAutoMovieJointPose = b.joints[i]!;
    if (
      ja.bone !== jb.bone ||
      !Object.is(ja.flexion, jb.flexion) ||
      !Object.is(ja.abduction, jb.abduction) ||
      !Object.is(ja.twist, jb.twist)
    )
      return false;
  }
  return true;
}

describe("prepareDirectHumanFrame and prepareReadHumanBones", () => {
  test("matches prepareProjectedHumanFrame bit-for-bit across root, joint, limb, and -0 values", () => {
    const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
    const motion: IAutoMovieMotionHumanPrepared = preparedMotion.of([
      {
        type: "root",
        start: 0,
        end: 1,
        position: preparedCurve.line(1, [0, 0.94, 0], [0, 0.94, 0.5]),
        rotation: {
          times: [0, 1],
          width: 4,
          degree: 0,
          coefficients: [-0, 0, -0],
          origins: [0, 0, 0, 1],
        },
      },
      {
        type: "joint",
        bone: "spine",
        start: 0,
        end: 1,
        blend: "replace",
        angles: preparedCurve.line(1, [-0, 2, -0], [4, -2, 1]),
      },
      {
        type: "limb",
        limb: "leftLeg",
        start: 0,
        end: 1,
        position: preparedCurve.line(1, [0.1, 0.08, 0.05], [0.1, 0.08, 0.35]),
        rotation: {
          times: [0, 1],
          width: 4,
          degree: 0,
          coefficients: [0, 0, 0],
          origins: [0, 0, 0, 1],
        },
        swivel: preparedCurve.held(0),
        twist: preparedCurve.held(0),
      },
    ]);
    const direct = prepareDirectHumanFrame(body, motion, SIX);
    const projected = prepareProjectedHumanFrame(body, motion, SIX);
    assert.ok(direct !== undefined && projected !== undefined);
    for (const t of [0, 0.25, 0.5, 0.75, 0.99, 0.25, 0]) {
      assert.ok(samePose(direct(t), projected(t)), `bit-exact pose at t=${t}`);
    }
  });

  test("a partial arm demand reads an end attitude only to place a pivot", () => {
    const body = motionHumanBody("m-average");
    for (const pivot of [undefined, { x: 0, y: 0.05, z: 0 }]) {
      let turns: number = 0;
      const motion = preparedMotion.of([{
        type: "limb",
        limb: "rightArm",
        start: 0,
        end: 1,
        position: preparedCurve.line(1, [-0.3, 0.2, 0.3], [-0.2, 0.35, 0.45]),
        get rotation(): IAutoMovieMotionHumanPreparedCurve {
          ++turns;
          return preparedCurve.yaw(1, 70);
        },
        ...(pivot === undefined ? {} : { pivot }),
        weight: preparedCurve.line(1, [0], [1]),
        swivel: preparedCurve.held(0.05),
        twist: preparedCurve.held(0.15),
      }]);
      const all = prepareDirectHumanFrame(body, motion, ["rightHand"])!;
      for (const bone of ["rightUpperArm", "rightLowerArm"] as const) {
        turns = 0;
        const partial = prepareDirectHumanFrame(body, motion, [bone])!;
        for (const t of [0.75, 0.2, 0.5, 0.2]) {
          const expected = all(t).joints.find((joint) => joint.bone === bone)!;
          const actual = partial(t).joints.find((joint) => joint.bone === bone)!;
          for (const angle of ["flexion", "abduction", "twist"] as const)
            assert.ok(nclose(actual[angle]!, expected[angle]!, 1e-10));
        }
        if (pivot === undefined) assert.equal(turns, 0);
        else assert.ok(turns > 0);
      }
    }
  });

  test("isolates sharedJoints workspace across reentrant calls", () => {
    const base: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
    const motion: IAutoMovieMotionHumanPrepared = preparedMotion.of([
      {
        type: "joint",
        bone: "head",
        start: 0,
        end: 1,
        blend: "replace",
        angles: preparedCurve.line(1, [0, 0, 0], [20, 10, 5]),
      },
    ]);
    const original: IAutoMovieClampPose.IPrepared = base.projection;
    let reentered: boolean = false;
    let nestedPose: IAutoMoviePose | undefined;
    let direct: ((t: number) => IAutoMoviePose) | undefined;
    const joints: IAutoMovieClampPose.IJoints = Object.assign(
      (joint: IAutoMovieJointPose): IAutoMovieJointPose => original.joints(joint),
      {
        values(
          bone: AutoMovieHumanoidBone,
          flexion: number | null,
          abduction: number | null,
          twist: number | null,
        ): IAutoMovieJointPose {
          if (!reentered && direct !== undefined && bone === "head") {
            reentered = true;
            nestedPose = direct(0.25);
          }
          return original.joints.values(bone, flexion, abduction, twist);
        },
      },
    );
    const body: IAutoMovieMotionHumanBody = {
      ...base,
      settled: [],
      projection: Object.assign(
        (pose: IAutoMoviePose): IAutoMoviePose => original(pose),
        { joints, values: original.values },
      ),
    };
    const reference = prepareProjectedHumanFrame(
      { ...base, settled: [] },
      motion,
      ["head"],
    );
    direct = prepareDirectHumanFrame(body, motion, ["head"]);
    assert.ok(direct !== undefined && reference !== undefined);
    const outer: IAutoMoviePose = direct(0.75);
    assert.ok(nestedPose !== undefined && samePose(nestedPose, reference(0.25)));
    assert.ok(samePose(outer, reference(0.75)));
    assert.ok(samePose(direct(0.5), reference(0.5)));
  });

  test("bone demands share a rig within one performance and invalidate when prepareBones changes", () => {
    const base: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
    let prepareBonesCalls: number = 0;
    const rig: IAutoMovieMotionHumanBody["poseResolution"] =
      base.poseResolution;
    const poseResolution: IAutoMovieMotionHumanBody["poseResolution"] =
      Object.create(rig);
    poseResolution.prepareBones = (requested) => {
      ++prepareBonesCalls;
      return rig.prepareBones(requested);
    };
    const body: IAutoMovieMotionHumanBody = { ...base, poseResolution };
    const input: ConstructorParameters<typeof HumanPerformanceState>[0] = {
      seed: "bind-cache-guard",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
        {
          subject: "b",
          body,
          at: { x: 2, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: {
        type: "parallel",
        parts: [
          AutoMovieMotionHumanChain.subject("a").play({
            name: "walk",
            template: AutoMovieMotionHumanGait.walk,
            params: { to: { x: 0, y: 0, z: 1.25 } },
          }).node,
          AutoMovieMotionHumanChain.subject("b").play({
            name: "walk",
            template: AutoMovieMotionHumanGait.walk,
            params: { to: { x: 2, y: 0, z: 1.25 } },
          }).node,
        ],
      },
    };
    const state: HumanPerformanceState = new HumanPerformanceState(input);
    const other: HumanPerformanceState = new HumanPerformanceState(input);
    prepareBonesCalls = 0;
    const readA = prepareHumanDisplayedPerformer(state, [], "a").prepareBones(SIX);
    const readB = prepareHumanDisplayedPerformer(state, [], "b").prepareBones(SIX);
    assert.equal(prepareBonesCalls, 1);
    assert.ok(readA(0.5)[0] !== undefined || readB(0.5)[0] !== undefined);

    // Replacing prepareBones invalidates the cached demand.
    const prev = body.poseResolution.prepareBones;
    body.poseResolution.prepareBones = (requested) => prev(requested);
    prepareHumanDisplayedPerformer(state, [], "a").prepareBones(SIX);
    assert.equal(prepareBonesCalls, 2);

    prepareBonesCalls = 0;
    const first = prepareHumanDisplayedPerformer(state, [], "a").prepareBones(["head"]);
    const second = prepareHumanDisplayedPerformer(other, [], "a").prepareBones(["head"]);
    const individual: number = prepareBonesCalls;
    const batch: ReturnType<typeof prepareHumanPlaybackFrame> = prepareHumanPlaybackFrame(state, [], state.end, {
      people: [{ subject: "a", bones: SIX }, { subject: "b", bones: [...SIX].reverse() }],
    });
    assert.ok(batch.success);
    const grouped: number = prepareBonesCalls - individual;
    for (const time of [1, 0, 0.5, 1]) {
      const frame = batch.value(time);
      const head: number = AutoMovieCoreBoneIndex.head;
      const x: number = first(time)[head]!.worldPosition.x;
      assert.ok(nclose(second(time)[head]!.worldPosition.x, x, 1e-12));
      assert.ok(nclose(frame.people[0]!.bones![head]!.worldPosition.x, x, 1e-12));
      assert.ok(nclose(frame.people[1]!.bones![head]!.worldPosition.x, readB(time)[head]!.worldPosition.x, 1e-12));
    }
    assert.deepEqual([individual, grouped, prepareBonesCalls - grouped - individual], [2, 1, 0]);
    for (const subject of ["a", "b", "a", "b"])
      prepareHumanDisplayedPerformer(state, [], subject).prepareBones(subject === "a" ? SIX : ["head"]);
    assert.equal(prepareBonesCalls, 3, "alternating actors should keep both selections");
  });

  test("prepareReadSettledHumanPose evaluates direct-track walks directly and matches composed read bit-for-bit", () => {
    const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
    const state = new HumanPerformanceState({
      seed: "direct-settled-pose",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "walk",
        template: AutoMovieMotionHumanGait.walk,
        params: { to: { x: 0, y: 0, z: 1.5 } },
      }).node,
    });
    const person = state.people[0]!;
    const segment = person.segments[0]!;
    const posed = preparePosedHumanFrame(body);
    const originalRead = segment.composed.read;
    const reference = (t: number): IAutoMoviePose =>
      posed(originalRead(t).posture);
    const readPose = prepareReadSettledHumanPose(person);
    let composedReads: number = 0;
    segment.composed = {
      ...segment.composed,
      read: (...args) => {
        ++composedReads;
        return originalRead(...args);
      },
    };
    // Restore original composed reference so the direct binding matches.
    const directRead = prepareReadSettledHumanPose(person);
    composedReads = 0;
    for (const t of [0.9, 0.2, 0.55, 0.1, 0.75, 0.2, 0.9]) {
      assert.ok(samePose(directRead(t), reference(t)), `bit-exact full pose at t=${t}`);
    }
    assert.equal(composedReads, 0, "full-skeleton direct read should bypass composed.read");
    assert.ok(samePose(readPose(0.5), reference(0.5)));
  });
});
