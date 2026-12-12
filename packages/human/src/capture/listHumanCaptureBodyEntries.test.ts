import assert from "node:assert/strict";
import type {
  IAutoMovieBone,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
  IAutoMovieHumanSkinInstanceUpdateResult,
} from "@automovie/interface";
import { test } from "vitest";

import { prepareHumanSkin } from "../internal/skin-rig/prepareHumanSkin";
import { createHumanSkinTubeFace } from "../internal/test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../internal/test/skin-rig/createHumanSkinTubeFrames";
import { createHumanSkinTubeMesh } from "../internal/test/skin-rig/createHumanSkinTubeMesh";
import { listHumanCaptureBodyEntries } from "./listHumanCaptureBodyEntries";

test("combined limit poses use each side's own clinical endpoint", (): void => {
  const prepared: IAutoMovieHumanPreparedSkin = prepareHumanSkin(
    createHumanSkinTubeMesh(),
    createHumanSkinTubeFrames(),
    { ...createHumanSkinTubeFace(), contact: false },
  );
  const bones: IAutoMovieBone[] = structuredClone(prepared.skeleton.bones);
  for (const bone of bones) {
    if (bone.bone === "leftUpperArm") bone.constraint!.abduction!.max = 156;
    if (bone.bone === "rightUpperArm") bone.constraint!.abduction!.max = 162;
    if (bone.bone === "rightUpperLeg") bone.constraint!.flexion!.max = 127;
    if (bone.bone === "rightThumbMetacarpal")
      bone.constraint!.abduction!.max = 24;
  }
  const entries = listHumanCaptureBodyEntries({ bones });
  const raised = entries.find(
    (entry) => entry.name === "arms-overhead-twisted",
  )!;
  const hips = entries.find(
    (entry) => entry.name === "hip-flexion-limit-both",
  )!;
  const hand = entries.find((entry) => entry.name === "hand-spread")!;
  assert.equal(
    raised.joints.find((joint) => joint.bone === "leftUpperArm")!.abduction,
    156,
  );
  assert.equal(
    raised.joints.find((joint) => joint.bone === "rightUpperArm")!.abduction,
    162,
  );
  assert.equal(
    hips.joints.find((joint) => joint.bone === "rightUpperLeg")!.flexion,
    127,
  );
  assert.equal(
    hand.joints.find((joint) => joint.bone === "rightThumbMetacarpal")!
      .abduction,
    24,
  );
});

/** Submit all combinations and sweep entries to the same admission check as the capture subject. */
test("the prepared skin admits every whole-body pose, including the spread thumb", (): void => {
  const prepared: IAutoMovieHumanPreparedSkin = prepareHumanSkin(
    createHumanSkinTubeMesh(),
    createHumanSkinTubeFrames(),
    { ...createHumanSkinTubeFace(), contact: false },
  );
  const instance: IAutoMovieHumanSkinInstance = prepared.instantiate();
  try {
    const refused: string[] = [];
    for (const entry of listHumanCaptureBodyEntries(prepared.skeleton)) {
      const result: IAutoMovieHumanSkinInstanceUpdateResult =
        instance.applyPose({
          skeleton: prepared.skeleton.id,
          root: null,
          joints: [...entry.joints],
        });
      if (!result.success) refused.push(`${entry.name} - ${result.reason}`);
    }
    assert.deepEqual(refused, []);
  } finally {
    instance.dispose();
  }
});
