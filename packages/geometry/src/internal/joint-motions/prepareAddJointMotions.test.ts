import type {
  IAutoMovieJointConstraint,
  IAutoMovieJointMotion,
  IAutoMoviePose,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryTransform as Transform } from "../../math/algebra/AutoMovieGeometryTransform";
import { prepareAddJointMotions } from "./prepareAddJointMotions";

test("skip humanoid ranges for tongue controls and bind the jaw range once when it joins", () => {
  let reads: number = 0;
  const skeleton: IAutoMovieSkeleton = {
    id: "face",
    bones: [{
      bone: "jaw", parent: null, rest: Transform.identity(),
      get constraint(): IAutoMovieJointConstraint {
        ++reads;
        return { flexion: { min: 0, max: 20 }, abduction: null, twist: null };
      },
    }],
    helpers: [{
      bone: "tongueRoot", parent: "jaw", rest: Transform.identity(),
      constraint: { flexion: { min: 0, max: 10 }, abduction: null, twist: null },
    }],
  };
  const motion: IAutoMovieJointMotion = { joint: "tongueRoot", flexion: 30, abduction: 0, twist: 0 };
  const rest: IAutoMoviePose = { skeleton: skeleton.id, root: null, joints: [] };
  assert.equal(prepareAddJointMotions(skeleton, [])(rest, []), rest);
  const tongue = prepareAddJointMotions(skeleton, [motion]);
  assert.equal(tongue(rest, [1]).helpers![0]!.flexion, 10);
  assert.equal(reads, 0);
  const both = prepareAddJointMotions(skeleton, [motion, { ...motion, joint: "jaw" }]);
  assert.equal(reads, 1);
  assert.equal(both(rest, [1, 1]).joints[0]!.flexion, 20);
  assert.equal(both(rest, [0, 0]), rest);
  assert.equal(both(rest, [0, 0.5]).joints[0]!.flexion, 15);
  assert.equal(tongue(rest, [1]).joints.length, 0);
  assert.equal(reads, 1);
});

test("sum before projection, skip idle terms and keep nested reads independent", () => {
  const skeleton: IAutoMovieSkeleton = {
    id: "face",
    bones: [],
    helpers: [{
      bone: "tongueRoot", parent: "jaw", rest: Transform.identity(),
      constraint: { flexion: { min: 0, max: 30 }, abduction: null, twist: null },
    }],
  };
  const pose: IAutoMoviePose = {
    skeleton: "face", root: null, joints: [],
    helpers: [{
      bone: "tongueRoot", flexion: 5, abduction: null, twist: null,
      scale: { x: 2, y: 1, z: 1 },
    }],
  };
  let reads: number = 0;
  const add = prepareAddJointMotions(skeleton, [
    { joint: "tongueRoot", flexion: 50, abduction: 0, twist: 0 },
    {
      joint: "tongueRoot", abduction: 0, twist: 0,
      get flexion(): number {
        ++reads;
        assert.equal(add(pose, [1, 0]).helpers![0]!.flexion, 30);
        return -40;
      },
    },
  ]);
  assert.equal(add(pose, [0, 0]), pose);
  assert.equal(add(pose, [1, 0]).helpers![0]!.flexion, 30);
  assert.equal(reads, 0);
  const combined = add(pose, [1, 1]).helpers![0]!;
  assert.equal(combined.flexion, 15);
  assert.equal(combined.scale?.x, 2);
  assert.equal(add(pose, [0, 1]).helpers![0]!.flexion, 0);
  assert.equal(add(pose, [0, 0]), pose);
  assert.equal(reads, 2);
  assert.equal(combined.flexion, 15);
});
