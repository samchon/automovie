import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieBone,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieJointConstraint,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../test/skin-rig/createHumanSkinTubeFrames";
import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import type { IHumanJawRig } from "./IHumanJawRig";
import { deriveHumanJawRig } from "./deriveHumanJawRig";
import { deriveHumanSkinSkeleton } from "./deriveHumanSkinSkeleton";

/**
 * @evidence contracts/development/testing.md#behavioral-verification Count the motion samples read while deriving both signed jaw limits. Use a negative extremum on each axis from a different channel.
 * @evidence contracts/development/testing.md#independent-expectations A bilateral limit includes both signs of each largest excursion. Each channel supplies just one excursion on each axis.
 */
test("both ends of each jaw range use one measurement per channel", (): void => {
  const frames: Map<string, IAutoMovieHumanSegmentFrame> = createHumanSkinTubeFrames();
  const jaw: IHumanJawRig = deriveHumanJawRig(
    frames.get("eye")!.origin,
    createHumanSkinTubeFace().mouth,
  );
  let reads: number = 0;
  jaw.channels = jaw.channels.map(
    (channel: IHumanJawRig.IChannel, index: number): IHumanJawRig.IChannel => ({
      ...channel,
      get abduction(): number {
        ++reads;
        return index === 1 ? -7 : 0;
      },
      get twist(): number {
        ++reads;
        return index === 2 ? -5 : 0;
      },
    }),
  );
  const rig: IHumanDerivedSkinRig = deriveHumanSkinSkeleton(frames, jaw);
  const limits: IAutoMovieJointConstraint = rig.skeleton.bones.find(
    (bone: IAutoMovieBone): boolean => bone.bone === "jaw",
  )!.constraint!;
  assert.deepEqual(limits.abduction, { min: -7, max: 7 });
  assert.deepEqual(limits.twist, { min: -5, max: 5 });
  assert.equal(reads, 2 * jaw.channels.length);
});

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

test("places the articulated head pivot at Chancey et al. 2007 OC-C2 scaled by head size", (): void => {
  for (const scale of [0.75, 1, 1.2]) {
    const frames: Map<string, IAutoMovieHumanSegmentFrame> =
      createHumanSkinTubeFrames(scale);
    const rig: IHumanDerivedSkinRig = deriveHumanSkinSkeleton(
      frames,
      deriveHumanJawRig(
        frames.get("eye")!.origin,
        createHumanSkinTubeFace().mouth,
      ),
    );
    const bitragion = frames.get("head")!.origin;
    const eye = frames.get("eye")!.origin;
    const spanM: number =
      Math.hypot(eye[0] - bitragion[0], eye[1] - bitragion[1]) / 1000;
    const headScale: number = spanM / 0.0777;
    const headOrigin = rig.jointPositions.get("head")!;
    const expectedX: number = bitragion[0] / 1000 - 0.017 * headScale;
    const expectedY: number = bitragion[1] / 1000 - 0.0331 * headScale;
    assert.ok(
      Math.abs(headOrigin[0] - expectedX) < 1e-12,
      `scale ${scale}: X=${headOrigin[0]} vs ${expectedX}`,
    );
    assert.ok(
      Math.abs(headOrigin[1] - expectedY) < 1e-12,
      `scale ${scale}: Y=${headOrigin[1]} vs ${expectedY}`,
    );
    assert.equal(headOrigin[2], 0);
  }
});

test("places sternoclavicular shoulder pivots at 8% of glenohumeral half-span with bilateral symmetry", (): void => {
  for (const scale of [0.75, 1, 1.2]) {
    const frames: Map<string, IAutoMovieHumanSegmentFrame> =
      createHumanSkinTubeFrames(scale);
    const rig: IHumanDerivedSkinRig = deriveHumanSkinSkeleton(
      frames,
      deriveHumanJawRig(
        frames.get("eye")!.origin,
        createHumanSkinTubeFace().mouth,
      ),
    );
    const rUA = rig.jointPositions.get("rightUpperArm")!;
    const rSh = rig.jointPositions.get("rightShoulder")!;
    const lSh = rig.jointPositions.get("leftShoulder")!;
    assert.ok(Math.abs(rSh[0] - rUA[0]) < 1e-12);
    assert.ok(Math.abs(rSh[1] - (rUA[1] + 0.015)) < 1e-12);
    assert.ok(Math.abs(rSh[2] - rUA[2] * 0.08) < 1e-12);
    assert.ok(Math.abs(lSh[0] - rSh[0]) < 1e-12);
    assert.ok(Math.abs(lSh[1] - rSh[1]) < 1e-12);
    assert.ok(Math.abs(lSh[2] + rSh[2]) < 1e-12);
  }
});
