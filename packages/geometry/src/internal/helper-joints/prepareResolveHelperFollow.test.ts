import { nclose } from "@automovie/config";
import type { IAutoMovieHelperDriverPose, IAutoMoviePose } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryTransform as Transform } from "../../math/algebra/AutoMovieGeometryTransform";
import { prepareResolveHelperFollow } from "./prepareResolveHelperFollow";

test("stop both eyelids at contact without changing the input or the next read", () => {
  const follow = prepareResolveHelperFollow({
    bones: [],
    helpers: [
      {
        bone: "leftUpperLid", parent: "head", rest: Transform.identity(),
        constraint: { flexion: { min: 0, max: 30 }, abduction: null, twist: null },
        closure: { opposite: "leftLowerLid", axis: "flexion", contact: 15 },
      },
      {
        bone: "leftLowerLid", parent: "head", rest: Transform.identity(),
        constraint: { flexion: { min: -15, max: 0 }, abduction: null, twist: null },
      },
    ],
  });
  const closed: IAutoMoviePose = {
    skeleton: "face", root: null, joints: [],
    helpers: [
      { bone: "leftUpperLid", flexion: 20, abduction: null, twist: null },
      { bone: "leftLowerLid", flexion: -10, abduction: null, twist: null },
    ],
  };
  const stopped = follow(closed);
  assert.equal(stopped.helpers![0]!.flexion, 10);
  assert.equal(stopped.helpers![1]!.flexion, -5);
  assert.equal(follow(stopped), stopped);
  assert.equal(closed.helpers![0]!.flexion, 20);
  assert.equal(closed.helpers![1]!.flexion, -10);
});

test("use the last eye angle, stop the lid at its range and clear the last read", () => {
  const follow = prepareResolveHelperFollow({
    bones: [],
    helpers: [{
      bone: "leftUpperLid", parent: "head", rest: Transform.identity(),
      constraint: { flexion: { min: -5, max: 15 }, abduction: null, twist: null },
      follow: {
        source: "leftEye",
        terms: [{ from: "flexion", to: "flexion", positive: 0.5, negative: 0.25 }],
      },
    }],
  });
  const pose: IAutoMoviePose = { skeleton: "face", root: null, joints: [] };
  function read(angle: number): number {
    const eye = { bone: "leftEye", flexion: 20, abduction: null, twist: null } as const;
    return follow({ ...pose, joints: [eye, { ...eye, flexion: angle }] }).helpers![0]!.flexion!;
  }
  assert.equal(read(40), 15);
  assert.equal(read(-12), -3);
  assert.equal(follow(pose), pose);
  assert.equal(read(20), 10);
});

test("refuse a driver whose examples represent the same rotation", () => {
  const rest: IAutoMovieHelperDriverPose = {
    name: "rest", flexion: 0, abduction: 0, twist: 0, helpers: [],
  };
  assert.throws(() => prepareResolveHelperFollow({
    bones: [],
    drivers: [{
      name: "lid", source: "leftEye", distance: "rotation", kernel: "gaussian",
      radius: 60, normalize: false, threshold: 0, poses: [rest, { ...rest, name: "duplicate" }],
    }],
  }), /lid.*singular kernel matrix/);
});

test("prepare driver examples once and evaluate reordered poses against the selected rig", () => {
  let preparations: number = 0;
  function bind(correction: number): ReturnType<typeof prepareResolveHelperFollow> {
    return prepareResolveHelperFollow({
      bones: [],
      helpers: [{
        bone: "leftUpperLid", parent: "head", rest: Transform.identity(),
        constraint: { flexion: { min: -20, max: 20 }, abduction: null, twist: null },
      }],
      drivers: [{
        name: "lid", source: "leftEye", distance: "rotation", kernel: "linear",
        get radius(): number {
          ++preparations;
          return 15;
        },
        normalize: false, threshold: 0,
        poses: [
          { name: "rest", flexion: 0, abduction: 0, twist: 0, helpers: [] },
          { name: "down", flexion: 30, abduction: 0, twist: 0, helpers: [
            { bone: "leftUpperLid", flexion: correction, abduction: null, twist: null },
          ] },
        ],
      }],
    });
  }
  const down: IAutoMoviePose = {
    skeleton: "face", root: null,
    joints: [{ bone: "leftEye", flexion: 30, abduction: 0, twist: 0 }],
  };
  const neutral: IAutoMoviePose = { ...down, joints: [] };
  const first = bind(10);
  assert.equal(preparations, 1);
  const prior = first(down);
  assert.equal(first(neutral), neutral);
  assert.ok(nclose(prior.helpers![0]!.flexion!, 10, 1e-12));
  assert.equal(preparations, 1);
  const changed = bind(5);
  assert.equal(changed(neutral), neutral);
  assert.ok(nclose(changed(down).helpers![0]!.flexion!, 5, 1e-12));
  assert.ok(nclose(first(down).helpers![0]!.flexion!, 10, 1e-12));
  assert.equal(first(neutral), neutral);
  assert.equal(preparations, 2);
});
