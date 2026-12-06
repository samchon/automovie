import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { prepareCarryHumanPosture } from "./prepareCarryHumanPosture";

const yaw = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
const origin = { position: { x: 0, y: 0, z: 0 }, rotation: yaw(0) } as never;
const posture: IAutoMovieMotionHumanPosture = {
  root: { x: 1, y: 0.9, z: 0 },
  yaw: 10,
  pitch: 0,
  roll: 0,
  joints: {},
  limbs: {
    leftLeg: { point: { x: 1, y: 0.1, z: 0 }, bend: { x: 1, y: 0.5, z: 0.1 } },
    rightArm: { point: { x: 0, y: 0, z: 0.3 }, bend: { x: 0.2, y: -0.2, z: 0.1 }, on: "chest" },
  },
};
const carry = prepareCarryHumanPosture(origin)(posture);

test("keeps the posture where it is at the origin frame", () => {
  const still = carry(origin);
  assert.ok(vclose(still.root, posture.root, 1e-15));
  assert.ok(nclose(still.yaw, 10, 1e-12));
});

test("carries the root and world goals rigidly with the frame, adds its heading, and keeps goals already on a body frame", () => {
  const moved = carry({ position: { x: 0, y: 0, z: 0 }, rotation: yaw(90) } as never);
  // A quarter turn about +Y takes +X to -Z.
  assert.ok(vclose(moved.root, { x: 0, y: 0.9, z: -1 }, 1e-12));
  assert.ok(nclose(moved.yaw, 100, 1e-9));
  assert.ok(vclose(moved.limbs.leftLeg!.point, { x: 0, y: 0.1, z: -1 }, 1e-12));
  assert.equal(moved.limbs.rightArm, posture.limbs.rightArm);
});
