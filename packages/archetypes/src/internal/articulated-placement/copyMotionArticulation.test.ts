import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { copyMotionArticulation } from "./copyMotionArticulation";

test("copies a motion so a change to the copy leaves the original as it was", (): void => {
  const motion: AutoMovieArchetypeFrame.IMotion = { rotation: { x: 0, y: 0.6, z: 0, w: 0.8 }, translation: { x: 1, y: 2, z: 3 } };
  const copy = copyMotionArticulation(motion);
  assert.deepEqual(copy, motion);
  assert.notEqual(copy.rotation, motion.rotation);
  assert.notEqual(copy.translation, motion.translation);
  copy.translation.x = 9;
  copy.rotation.w = 0;
  assert.deepEqual(motion, { rotation: { x: 0, y: 0.6, z: 0, w: 0.8 }, translation: { x: 1, y: 2, z: 3 } });
});
