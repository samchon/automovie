import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieResolvedBone, IAutoMovieResolvedBones } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bindHumanWornGripFrame } from "./bindHumanWornGripFrame";

test("reads the worn bone's world pose from its canonical slot as fresh values", () => {
  const bound = bindHumanWornGripFrame("head");
  assert.equal(bound.index, AutoMovieEngineBoneIndex.head);
  const bone = {
    worldPosition: { x: 1, y: 2, z: 3 },
    worldRotation: { x: 0, y: 0, z: 0, w: 1 },
  } as IAutoMovieResolvedBone;
  const bones: IAutoMovieResolvedBones = [];
  (bones as IAutoMovieResolvedBone[])[bound.index] = bone;
  const frame = bound.frame(bones);
  assert.deepEqual(frame, { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } });
  // The frame is a copy: a later change to the bone leaves it as read.
  assert.notEqual(frame.position, bone.worldPosition);
  assert.notEqual(frame.rotation, bone.worldRotation);
});
