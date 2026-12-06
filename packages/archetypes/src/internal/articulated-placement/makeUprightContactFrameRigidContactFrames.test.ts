import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { makeUprightContactFrameRigidContactFrames } from "./makeUprightContactFrameRigidContactFrames";

test("stands an unrotated frame at the point with copies of its inputs", (): void => {
  const scale: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };
  const at: IAutoMovieVector3 = { x: 4, y: 0, z: -2 };
  const frame: IAutoMovieTransform = makeUprightContactFrameRigidContactFrames(scale, at);
  assert.deepEqual(frame, {
    translation: { x: 4, y: 0, z: -2 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  });
  at.x = 0;
  scale.y = 0;
  assert.deepEqual(frame.translation, { x: 4, y: 0, z: -2 });
  assert.deepEqual(frame.scale, { x: 1, y: 1, z: 1 });
});
