import assert from "node:assert/strict";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";
import { test } from "vitest";

import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../test/skin-rig/createHumanSkinTubeFrames";
import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import { buildHumanSkinCorrectives } from "./buildHumanSkinCorrectives";
import { deriveHumanJawRig } from "./deriveHumanJawRig";
import { deriveHumanSkinSkeleton } from "./deriveHumanSkinSkeleton";

test("axilla lift follows the combined arm weight across a seam and leaves pure vertices fixed", (): void => {
  const frames: Map<string, IAutoMovieHumanSegmentFrame> = createHumanSkinTubeFrames();
  const rig: IHumanDerivedSkinRig = deriveHumanSkinSkeleton(
    frames,
    deriveHumanJawRig(frames.get("eye")!.origin, createHumanSkinTubeFace().mouth),
  );
  const shoulder: AutoMovieVector3Tuple = rig.jointPositions.get("rightUpperArm")!;
  const point: AutoMovieVector3Tuple = [shoulder[0], shoulder[1] - 0.04, shoulder[2]];
  // Coincident points bound to trunk, mixed arm, pure arm, and the same
  // mixed arm with its weight split over the swing and roll joints.
  const targets: IAutoMovieMeshMorphTarget[] = buildHumanSkinCorrectives(
    [...point, ...point, ...point, ...point],
    rig,
    {
      joints: ["upperChest", "rightUpperArm", "rightUpperArmTwist"],
      boneIndices: [0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2],
      weights: [1, 0, 0, 0.5, 0.5, 0, 0, 0.5, 0.5, 0.5, 0.25, 0.25],
    },
  );
  const lift: IAutoMovieMeshMorphTarget | undefined = targets.find(
    (target: IAutoMovieMeshMorphTarget): boolean => target.name === "right_shoulder_overhead_axilla_corrective",
  );
  assert.ok(lift);
  assert.deepEqual(lift.indices, [1, 3]);
  assert.deepEqual(lift.positions.slice(0, 3), lift.positions.slice(3));
  assert.equal(lift.positions[0], 0);
  assert.ok(lift.positions[1]! > 0);
  assert.ok(lift.positions[2]! < 0);
});
