import type { IAutoMovieJointConstraint, IAutoMovieResolvedBones } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareEye } from "./prepareEye";

const range = {
  flexion: { min: -30, max: 40 },
  twist: { min: -35, max: 35 },
} as IAutoMovieJointConstraint;
const bones = [{ worldPosition: { x: 0, y: 1.6, z: 0 } }] as unknown as IAutoMovieResolvedBones;
const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const eye = prepareEye(0, range);

test("aims the eye by atan2 across and asin down, in the head's frame", () => {
  const aim = eye(bones, IDENTITY, { x: Math.tan(Math.PI / 9), y: 1.6, z: 1 }, 0);
  assert.ok(nclose(aim.yaw, 20, 1e-9));
  assert.ok(nclose(aim.pitch, 0, 1e-9));
  const down = eye(bones, IDENTITY, { x: 0, y: 1.6 - Math.tan(Math.PI / 6), z: 1 }, 0);
  assert.ok(nclose(down.pitch, 30, 1e-9));
  assert.equal(eye(bones, IDENTITY, { x: 0, y: 0.6, z: 1 }, 0).pitch, 40);
});

test("clamps to the eye's range", () => {
  const aim = eye(bones, IDENTITY, { x: 10, y: 1.6, z: 1 }, 0);
  assert.equal(aim.yaw, 35);
  assert.equal(eye(bones, IDENTITY, { x: 0, y: 11.6, z: 1 }, 0).pitch, -30);
});

test("seeks a target behind on the side the gaze turns to", () => {
  const behindLeft = { x: 0.1, y: 1.6, z: -1 };
  assert.equal(eye(bones, IDENTITY, behindLeft, 1).yaw, 35);
  assert.equal(eye(bones, IDENTITY, behindLeft, -1).yaw, -35);
});
