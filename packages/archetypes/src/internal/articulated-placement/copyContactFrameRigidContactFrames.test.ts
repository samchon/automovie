import type { IAutoMovieTransform } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { copyContactFrameRigidContactFrames } from "./copyContactFrameRigidContactFrames";

test("copies every component so edits to either frame stay apart", (): void => {
  const frame: IAutoMovieTransform = {
    translation: { x: 1, y: 2, z: 3 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 2, y: 2, z: 2 },
  };
  const copy: IAutoMovieTransform = copyContactFrameRigidContactFrames(frame);
  assert.deepEqual(copy, frame);
  copy.translation.x = 9;
  copy.rotation.w = 0;
  copy.scale.z = 0;
  assert.deepEqual(frame, {
    translation: { x: 1, y: 2, z: 3 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 2, y: 2, z: 2 },
  });
});
