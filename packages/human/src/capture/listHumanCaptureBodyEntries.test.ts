import assert from "node:assert/strict";
import type {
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
      const result: IAutoMovieHumanSkinInstanceUpdateResult = instance.applyPose({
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
