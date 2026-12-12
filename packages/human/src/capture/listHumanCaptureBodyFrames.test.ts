import assert from "node:assert/strict";
import type { IAutoMovieHumanPreparedSkin, IAutoMovieJointPose } from "@automovie/interface";
import { test } from "vitest";

import { prepareHumanSkin } from "../internal/skin-rig/prepareHumanSkin";
import { createHumanSkinTubeFace } from "../internal/test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../internal/test/skin-rig/createHumanSkinTubeFrames";
import { createHumanSkinTubeMesh } from "../internal/test/skin-rig/createHumanSkinTubeMesh";
import { HUMAN_CAPTURE_BODY_REGIONS } from "./HUMAN_CAPTURE_BODY_REGIONS";
import type { IHumanCaptureBodyFrame } from "./IHumanCaptureBodyFrame";
import type { IHumanCapturePoseEntry } from "./IHumanCapturePoseEntry";
import { listHumanCaptureBodyEntries } from "./listHumanCaptureBodyEntries";
import { listHumanCaptureBodyFrames } from "./listHumanCaptureBodyFrames";

/**
 * @evidence contracts/development/common.md#meaningful-documentation A toe caption describes motion relative to the foot, regardless of the ankle's angle.
 * @evidence contracts/development/testing.md#behavioral-verification Compare the toe rotation in each named ankle action to the direction in its caption.
 * @evidence contracts/development/testing.md#independent-expectations In the clinical frame positive rotation about +Z raises the forward +X axis toward +Y. Curling reverses that rotation.
 */
test("ankle captions describe the toe motion relative to the foot", (): void => {
  const { skeleton }: IAutoMovieHumanPreparedSkin = prepareHumanSkin(
    createHumanSkinTubeMesh(),
    createHumanSkinTubeFrames(),
    { ...createHumanSkinTubeFace(), contact: false },
  );
  const entries: IHumanCapturePoseEntry[] = listHumanCaptureBodyEntries(skeleton);
  const errors: string[] = [];
  const directions: Set<string> = new Set();
  for (const { entry, view } of listHumanCaptureBodyFrames(entries, "matrix")) {
    if (view.name !== "front" || !entry.name.startsWith("ankle-")) continue;
    const toes: IAutoMovieJointPose | undefined = entry.joints.find(
      (joint: IAutoMovieJointPose): boolean => joint.bone === "rightToes",
    );
    assert.ok(toes?.flexion);
    const direction: string = toes.flexion > 0 ? "up" : "curled";
    directions.add(direction);
    if (!entry.name.endsWith(`toes-${direction}`)) errors.push(entry.name);
  }
  assert.equal(directions.size, 2);
  assert.deepEqual(errors, []);
});

test("neutral and oblique close-ups follow the moving views without changing the whole-body cameras", (): void => {
  const { skeleton }: IAutoMovieHumanPreparedSkin = prepareHumanSkin(
    createHumanSkinTubeMesh(),
    createHumanSkinTubeFrames(),
    { ...createHumanSkinTubeFace(), contact: false },
  );
  const entries: IHumanCapturePoseEntry[] = listHumanCaptureBodyEntries(skeleton);
  const matrix: IHumanCaptureBodyFrame[] = listHumanCaptureBodyFrames(
    entries,
    "matrix",
  );
  const closeups: IHumanCaptureBodyFrame[] = listHumanCaptureBodyFrames(
    entries,
    "closeups",
  );
  assert.equal(
    matrix.filter(
      (f: IHumanCaptureBodyFrame): boolean => f.entry.name === "neutral",
    ).length,
    10,
  );
  const neutral: number = closeups.findIndex(
    (f: IHumanCaptureBodyFrame): boolean => f.entry.name === "neutral",
  );
  assert.ok(neutral > 0);
  for (const region of HUMAN_CAPTURE_BODY_REGIONS)
    for (const view of region.views)
      assert.ok(
        closeups.some(
          (f: IHumanCaptureBodyFrame): boolean =>
            f.entry.name === "neutral" &&
            f.region === region &&
            f.view.name === view,
        ),
      );
  for (const [region, view] of [
    ["axilla", "below-right"],
    ["foot", "above-right"],
    ["elbow", "back-right"],
    ["knee", "back-right"],
  ]) {
    const index: number = closeups.findIndex(
      (f: IHumanCaptureBodyFrame): boolean =>
        f.region?.name === region && f.view.name === view,
    );
    assert.ok(index > neutral);
    assert.ok(
      Math.abs(Math.hypot(...closeups[index]!.view.direction) - 1) < 1e-12,
    );
    assert.ok(closeups[index]!.view.direction[0] < 0);
  }
});

/**
 * @evidence contracts/development/common.md#meaningful-documentation A mirrored hand or leg needs its own near-side camera, even when both limbs have equal clinical ranges.
 * @evidence contracts/development/testing.md#behavioral-verification Trace each isolated motion through the whole-body and regional frame lists. Check for a matching region and a camera on the moved side.
 * @evidence contracts/development/testing.md#independent-expectations Each constrained bone of the fixture has a nonzero angular range. The model faces +Z, so points on its left have positive world X.
 */
test("every constrained bone has a sweep and its own regional view", (): void => {
  const { skeleton }: IAutoMovieHumanPreparedSkin = prepareHumanSkin(
    createHumanSkinTubeMesh(),
    createHumanSkinTubeFrames(),
    { ...createHumanSkinTubeFace(), contact: false },
  );
  const entries: IHumanCapturePoseEntry[] = listHumanCaptureBodyEntries(skeleton);
  const closeups: IHumanCaptureBodyFrame[] = listHumanCaptureBodyFrames(entries, "closeups");
  const missing: string[] = [];
  const swept: Set<string> = new Set();
  for (const { entry, view } of listHumanCaptureBodyFrames(entries, "matrix")) {
    if (view.name !== "front" || entry.joints.length !== 1) continue;
    const name: string = entry.joints[0]!.bone;
    swept.add(name);
    if (!closeups.some((frame: IHumanCaptureBodyFrame): boolean => {
      if (frame.entry.name !== entry.name) return false;
      if (name.endsWith("Eye")) return frame.region?.centre === "head";
      if (name.startsWith("left"))
        return frame.region!.centre.startsWith("left") && frame.view.direction[0] > 0;
      if (name.startsWith("right"))
        return frame.region!.centre.startsWith("right") && frame.view.direction[0] < 0;
      return true;
    })) missing.push(entry.name);
  }
  for (const bone of skeleton.bones)
    if (bone.constraint !== null && !swept.has(bone.bone)) missing.push(bone.bone);
  assert.deepEqual(missing, []);
});
