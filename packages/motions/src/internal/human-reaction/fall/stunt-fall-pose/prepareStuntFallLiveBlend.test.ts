import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareStuntFallLiveBlend } from "./prepareStuntFallLiveBlend";

const FROM: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 1, z: 0 },
  yaw: 0,
  pitch: 0,
  roll: 10,
  joints: { spine: [0, 0, 0], neck: [10, 0, 0] },
  limbs: {},
  digits: { leftThumb: { point: { x: 0.1, y: 1, z: 0.2 }, surface: "pad" } },
};
const TO: IAutoMovieMotionHumanPosture = {
  root: { x: 2, y: 0.2, z: 0 },
  yaw: 90,
  pitch: -90,
  roll: 30,
  joints: { spine: [40, 0, 0] },
  limbs: {},
  rotation: { about: { x: 0, y: 1, z: 0 }, turn: { x: 0, y: 0, z: 0, w: 1 } },
  compression: 0.4,
};

test("blends every placement field and keeps the end posture's other fields", () => {
  const at = prepareStuntFallLiveBlend<undefined>(FROM, TO, {});
  const mid: IAutoMovieMotionHumanPosture = at(0.5, undefined);
  assert.deepEqual(mid.root, { x: 1, y: 0.6, z: 0 });
  assert.equal(mid.yaw, 45);
  assert.equal(mid.pitch, -45);
  assert.equal(mid.roll, 20);
  assert.equal(mid.joints.spine![0], 20);
  assert.equal(mid.compression, 0.4);
});

test("drops an explicit rotation, whose attitude the blended angles carry", () => {
  const at = prepareStuntFallLiveBlend<undefined>(FROM, TO, {});
  for (const weight of [0, 0.5, 1]) assert.equal(at(weight, undefined).rotation, undefined);
});

test("switches the digits at the half-way weight", () => {
  const at = prepareStuntFallLiveBlend<undefined>(FROM, TO, {});
  assert.deepEqual(at(0.49, undefined).digits, FROM.digits);
  assert.equal(at(0.5, undefined).digits, undefined);
});

test("reaches both end postures' placements at weights 0 and 1", () => {
  const at = prepareStuntFallLiveBlend<undefined>(FROM, TO, {});
  const start: IAutoMovieMotionHumanPosture = at(0, undefined);
  const end: IAutoMovieMotionHumanPosture = at(1, undefined);
  assert.deepEqual([start.root, start.yaw, start.pitch, start.roll], [FROM.root, 0, 0, 10]);
  assert.deepEqual([end.yaw, end.pitch, end.roll], [90, -90, 30]);
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(Math.abs(end.root[axis] - TO.root[axis]) < 1e-12, axis);
});
