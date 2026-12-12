import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieHumanSegmentFrame,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../test/skin-rig/createHumanSkinTubeFrames";
import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import { deriveHumanJawRig } from "./deriveHumanJawRig";
import { deriveHumanSkinSkeleton } from "./deriveHumanSkinSkeleton";

test("hip abduction carries the knee outward through seated flexion", (): void => {
  const frames: Map<string, IAutoMovieHumanSegmentFrame> =
    createHumanSkinTubeFrames();
  const rig: IHumanDerivedSkinRig = deriveHumanSkinSkeleton(
    frames,
    deriveHumanJawRig(
      frames.get("eye")!.origin,
      createHumanSkinTubeFace().mouth,
    ),
  );
  const resolve: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolvePose
  > = AutoMovieEngineKinematics.prepareResolvePose(
    rig.skeleton,
    rig.jointAxes,
    rig.restFrames,
  );
  for (const side of ["left", "right"] as const)
    for (const abduction of [-20, 0, 20]) {
      // A rotation about the pelvis lateral axis preserves lateral distance.
      // The synthetic thigh descends 430 mm and starts 15 mm outward.
      const radians: number = (abduction * Math.PI) / 180;
      const expected: number =
        0.43 * Math.sin(radians) + 0.015 * Math.cos(radians);
      for (const flexion of [0, 90, 95]) {
        const bones: IAutoMovieResolvedBone[] = resolve({
          skeleton: rig.skeleton.id,
          root: null,
          joints: [{ bone: `${side}UpperLeg`, flexion, abduction, twist: 0 }],
        });
        const hip: number = bones.find(
          (b: IAutoMovieResolvedBone): boolean => b.bone === `${side}UpperLeg`,
        )!.worldPosition.z;
        const knee: number = bones.find(
          (b: IAutoMovieResolvedBone): boolean => b.bone === `${side}LowerLeg`,
        )!.worldPosition.z;
        const lateral: number = (side === "right" ? 1 : -1) * (knee - hip);
        assert.ok(
          Math.abs(lateral - expected) < 1e-12,
          `${side} at ${flexion}°, ${abduction}° gave ${lateral} m, expected ${expected} m`,
        );
      }
    }
});
