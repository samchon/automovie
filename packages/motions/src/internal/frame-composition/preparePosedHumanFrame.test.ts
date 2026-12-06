import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePosedHumanFrame } from "./preparePosedHumanFrame";

test("copies the authored joints and turns the root about world up", async () => {
  const body = await humanFixtureBody("m-average");
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 2, y: 3, z: -1 },
    yaw: 90,
    pitch: 0,
    roll: 0,
    joints: { leftLowerArm: [125, 0, -20], head: [-22, 7, 12] },
    limbs: {},
  };
  const pose = preparePosedHumanFrame(body)(posture);
  assert.equal(pose.skeleton, body.skeleton.id);
  assert.deepEqual(pose.joints, [
    { bone: "leftLowerArm", flexion: 125, abduction: 0, twist: -20 },
    { bone: "head", flexion: -22, abduction: 7, twist: 12 },
  ]);
  assert.ok(pose.root);
  assert.deepEqual(pose.root.translation, { x: 2, y: 3, z: -1 });
  const { x, y, z, w } = pose.root.rotation;
  // A quarter turn about +Y uses the sine and cosine of 45 degrees.
  assert.equal(x, 0);
  assert.equal(z, 0);
  assert.ok(Math.abs(y - Math.SQRT1_2) < 1e-12);
  assert.ok(Math.abs(w - Math.SQRT1_2) < 1e-12);
});
