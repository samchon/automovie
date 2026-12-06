import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../../../test/src/support/unit";
import { prepareStuntFallBlendAt } from "./prepareStuntFallBlendAt";

const FROM: IAutoMovieMotionHumanPosture = {
  root: { x: 50, y: 50, z: 50 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: {},
  limbs: {},
};
const TO: IAutoMovieMotionHumanPosture = { ...FROM, root: { x: -50, y: -50, z: -50 }, pitch: -90 };

test("places both ends' roots under the live hips before blending", () => {
  const at = prepareStuntFallBlendAt(FROM, TO, { x: 0, y: 1, z: 0 }, { x: 0, y: 0.2, z: 0.5 });
  const hips = { x: 3, y: 1.1, z: -1 };
  const start: IAutoMovieMotionHumanPosture = at(hips, 0);
  assert.deepEqual(start.root, { x: 3, y: 1.1 - 1, z: -1 });
  const end: IAutoMovieMotionHumanPosture = at(hips, 1);
  assert.ok(Math.abs(end.root.y - (1.1 - 0.2)) < 1e-12 && Math.abs(end.root.z + 1.5) < 1e-12);
  const half: IAutoMovieMotionHumanPosture = at(hips, 0.5);
  assert.ok(Math.abs(half.root.y - (1.1 - 0.6)) < 1e-12);
  assert.equal(half.pitch, -45);
});

test("ignores the end postures' own roots", () => {
  const at = prepareStuntFallBlendAt(FROM, TO, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 });
  assert.deepEqual(at({ x: 1, y: 2, z: 3 }, 0.7).root, { x: 1, y: 2, z: 3 });
});
