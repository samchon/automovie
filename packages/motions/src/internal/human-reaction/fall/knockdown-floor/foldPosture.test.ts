import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../../../test/src/support/unit";
import { foldPosture } from "./foldPosture";

test("builds a level, unturned posture at the origin with the fold's pitch and joints", () => {
  const joints: IAutoMovieMotionHumanPosture["joints"] = { spine: [35, 0, 0], leftUpperLeg: [-80, 0, 5] };
  const posture: IAutoMovieMotionHumanPosture = foldPosture({ pitch: -70, joints });
  assert.deepEqual(posture.root, { x: 0, y: 0, z: 0 });
  assert.deepEqual([posture.yaw, posture.pitch, posture.roll], [0, -70, 0]);
  assert.equal(posture.joints, joints);
  assert.deepEqual(posture.limbs, {});
});

test("gives each call its own root", () => {
  const a = foldPosture({ pitch: 0, joints: {} });
  const b = foldPosture({ pitch: 0, joints: {} });
  assert.notEqual(a.root, b.root);
});
