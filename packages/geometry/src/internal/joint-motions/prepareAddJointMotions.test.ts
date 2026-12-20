import type { IAutoMoviePose, IAutoMovieSkeleton } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryTransform as Transform } from "../../math/algebra/AutoMovieGeometryTransform";
import { prepareAddJointMotions } from "./prepareAddJointMotions";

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
