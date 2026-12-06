import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { HumanHandFrameWorldBone } from "./HumanHandFrameWorldBone";
import { prepareHumanHandFramePoint } from "./prepareHumanHandFramePoint";

test("captures the hand offset once and follows only the requested wrist", () => {
  const frame: IAutoMovieMotionHumanHand.IFrame = {
    point: { x: 0.25, y: 0, z: 0 },
    normal: { x: 0, y: 1, z: 0 },
    forward: { x: 0, y: 0, z: 1 },
  };
  let preparations: number = 0;
  const read = prepareHumanHandFramePoint("right", () => {
    ++preparations;
    return frame;
  });
  frame.point.x = 1;
  const bones: (HumanHandFrameWorldBone | undefined)[] = [];
  bones[AutoMovieEngineBoneIndex.leftHand] = {
    worldPosition: { x: 100, y: 100, z: 0 },
    worldRotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const first: HumanHandFrameWorldBone = {
    worldPosition: { x: 2, y: 3, z: 4 },
    worldRotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  bones[AutoMovieEngineBoneIndex.rightHand] = first;
  assert.deepEqual(read(bones), { x: 2.25, y: 3, z: 4 });
  bones[AutoMovieEngineBoneIndex.rightHand] = {
    worldPosition: { x: 4, y: 5, z: 6 },
    worldRotation: { x: 0, y: 0, z: 1, w: 0 },
  };
  assert.deepEqual(read(bones), { x: 3.75, y: 5, z: 6 });
  bones[AutoMovieEngineBoneIndex.rightHand] = first;
  assert.deepEqual(read(bones), { x: 2.25, y: 3, z: 4 });
  assert.equal(preparations, 1);
});

test("defers a failed offset to the read and reports the original error", () => {
  const missing = new Error("missing offset");
  let preparations: number = 0;
  const read = prepareHumanHandFramePoint("left", () => {
    ++preparations;
    throw missing;
  });
  for (const _ of [0, 1]) assert.throws(() => read([]), (error) => error === missing);
  assert.equal(preparations, 1);
});
