import type { IAutoMovieHelperDriverPose, IAutoMoviePose } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryTransform as Transform } from "../../math/algebra/AutoMovieGeometryTransform";
import { prepareResolveHelperFollow } from "./prepareResolveHelperFollow";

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
