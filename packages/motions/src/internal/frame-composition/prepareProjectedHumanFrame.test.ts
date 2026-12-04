import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieClampPose,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";

import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { standingPerformanceState } from "../../../../../test/src/features/internal/fixtures/standingPerformanceState";
import { preparedMotion } from "../../../../../test/src/features/internal/prepared/preparedMotion";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { composeHumanSegment } from "../../perform/internal/composeHumanSegment";
import { prepareFindSettledHumanSegment } from "../../perform/internal/prepareFindSettledHumanSegment";
import { prepareReadSettledHumanPose } from "../../perform/internal/prepareReadHumanFrame";

const SIX: readonly AutoMovieHumanoidBone[] = [
  "hips", "head", "leftHand", "rightHand", "leftFoot", "rightFoot",
];

test("binds moving ancestors and support frames without reading unused fingers", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const clamped: AutoMovieHumanoidBone[] = [];
  const original: IAutoMovieClampPose.IPrepared = body.projection;
  const joints: IAutoMovieClampPose.IJoints = Object.assign(
    (joint: IAutoMovieJointPose): IAutoMovieJointPose => {
      clamped.push(joint.bone);
      return original.joints(joint);
    },
    { values: original.joints.values },
  );
  const performance = walk({
    ...body,
    projection: Object.assign(
      (pose: IAutoMoviePose): IAutoMoviePose => original(pose),
      { joints, values: original.values },
    ),
  });
  const prepared = performance.preparePerformer("walker");
  const one = prepared.prepareBones(["head"]);
  const six = prepared.prepareBones(SIX);
  const all = prepared.prepareBones();
  const display = performance.frame({ people: [{ subject: "walker", bones: SIX, contacts: true }] });
  const complete = performance.frame({
    people: [{ subject: "walker", pose: true, bones: SIX, contacts: true }],
  });
  assert.ok(display.success);
  assert.ok(complete.success);
  const times = [
    performance.end / 2,
    0,
    performance.end + 0.5,
    performance.end / 5,
    performance.end,
    performance.end / 2,
  ];
  for (const time of times) {
    const expected = all(time);
    assert.deepEqual(one(time), select(expected, ["head"]));
    assert.deepEqual(six(time), select(expected, SIX));
    const projected: IAutoMovieMotionHumanPerformance.IDisplayedFrame =
      display.value(time).people[0]!;
    const full: IAutoMovieMotionHumanPerformance.IDisplayedFrame =
      complete.value(time).people[0]!;
    assert.deepEqual(projected.bones, full.bones);
    assert.deepEqual(projected.contacts, full.contacts);
  }
  clamped.length = 0;
  one(performance.end / 3);
  assert.ok(!clamped.includes("leftThumbProximal"));
  clamped.length = 0;
  all(performance.end / 3);
  assert.ok(clamped.includes("leftThumbProximal"));
});

test("reuses an admitted held pose and isolates nested caller mutations", async () => {
  const performance = walk(await humanFixtureBody("m-average"));
  const segment: IAutoMovieMotionHumanSegment = performance.segments("walker")[0]!;
  const original = segment.composed.read;
  let calls: number = 0;
  segment.composed.read = (...args) => {
    ++calls;
    return original(...args);
  };
  const pose = performance.pose("walker");
  const late: number = performance.end + 0.25;
  const first = pose(late);
  const expected = structuredClone(first);
  first.root!.translation.x += 5;
  first.root!.rotation.w = 0;
  first.joints[0]!.flexion = 179;
  assert.deepEqual(pose(late + 0.5), expected);
  assert.deepEqual(pose(late), expected);
  assert.equal(calls, 1);

  const bones = performance.preparePerformer("walker").prepareBones(SIX);
  const firstBones = bones(late);
  const expectedBones = structuredClone(firstBones);
  firstBones[AutoMovieEngineBoneIndex.head]!.worldPosition.x += 5;
  firstBones[AutoMovieEngineBoneIndex.head]!.worldRotation.w = 0;
  assert.deepEqual(bones(late + 0.5), expectedBones);

  segment.composed.read = (...args) => {
    const value = original(...args);
    const { root } = value.posture;
    return { ...value, posture: { ...value.posture, root: { ...root, x: root.x + 1 } } };
  };
  assert.equal(pose(late).root!.translation.x, expected.root!.translation.x + 1);
  assert.equal(
    bones(late)[AutoMovieEngineBoneIndex.head]!.worldPosition.x,
    expectedBones[AutoMovieEngineBoneIndex.head]!.worldPosition.x + 1,
  );
});

test("retains both exact held seconds before the next action", async () => {
  const { state } = await standingPerformanceState();
  const source: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const template: IAutoMovieMotionHumanSegment = source.segments[0]!;
  const reads: number[] = [];
  const first: IAutoMovieMotionHumanSegment = {
    ...template,
    offset: 1,
    entryTime: 1,
    end: 3,
    motion: {
      ...preparedMotion.of([{
        type: "posture",
        name: "still",
        slot: 0,
        over: false,
        start: 0,
        end: 2,
        channels: ["root"],
        driven: ["root"],
        read(t) {
          reads.push(t);
          return {
            ...source.initial,
            root: {
              ...source.initial.root,
              x: 0.5 <= t && t < 1.5 ? 0.5 : t,
            },
          };
        },
        still: { start: 0.5, end: 1.5 },
      }]),
      end: 2,
    },
  };
  const second: IAutoMovieMotionHumanSegment = {
    ...template,
    index: 1,
    entry: 1,
    offset: 4,
    entryTime: 4,
    end: 6,
  };
  const person: IAutoMovieMotionHumanSegment.IPerson = {
    ...source,
    segments: [first, second],
    entered: prepareFindSettledHumanSegment([first, second]),
  };
  first.composed = composeHumanSegment(person, first);
  second.composed = composeHumanSegment(person, second);
  const pose = prepareReadSettledHumanPose(person);
  reads.length = 0;
  const x = (t: number): number => pose(t).root!.translation.x;
  assert.deepEqual([1.6, 3.1, 2.4, 3.9].map(x), [0.5, 2, 0.5, 2]);
  assert.deepEqual(reads, [0.5, 2]);
  assert.equal(x(4), 0);
  assert.equal(x(3.2), 2);
  assert.deepEqual(reads, [0.5, 2]);
});

function walk(body: IAutoMovieMotionHumanBody): AutoMovieMotionHumanPerformance {
  return new AutoMovieMotionHumanPerformance({
    seed: "307",
    performers: [{
      subject: "walker",
      body,
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }],
    composition: AutoMovieMotionHumanChain.subject("walker").play({
      name: "walk",
      template: AutoMovieMotionHumanGait.walk,
      params: { to: { x: 0, y: 0, z: 1.25 } },
    }).node,
  });
}

function select(bones: IAutoMovieResolvedBones, asked: readonly AutoMovieHumanoidBone[]): IAutoMovieResolvedBones {
  const out: (IAutoMovieResolvedBone | undefined)[] = [];
  for (const bone of asked) {
    const slot: number = AutoMovieEngineBoneIndex[bone];
    out[slot] = bones[slot];
  }
  return out;
}
