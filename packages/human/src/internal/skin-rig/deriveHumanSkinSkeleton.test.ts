import { AutoMovieGeometryKinematicsOperations } from "@automovie/geometry";
import type {
  IAutoMovieBone,
  IAutoMovieJointConstraint,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieHumanSegmentFrame } from "../../typings/IAutoMovieHumanSegmentFrame";
import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../test/skin-rig/createHumanSkinTubeFrames";
import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import type { IHumanJawRig } from "./IHumanJawRig";
import { deriveHumanJawRig } from "./deriveHumanJawRig";
import { deriveHumanSkinSkeleton } from "./deriveHumanSkinSkeleton";
import { DEFAULT_HUMANOID_ROM } from "../humanoid-rom/DEFAULT_HUMANOID_ROM";

test("registered clinical turns keep native arm elevation across a collapsed thorax", () => {
  const frames = createHumanSkinTubeFrames();
  const jaw = deriveHumanJawRig(frames.get("eye")!.origin, createHumanSkinTubeFace().mouth);
  const source = deriveHumanSkinSkeleton(frames, jaw);
  const registered = deriveHumanSkinSkeleton(frames, jaw, "registered", undefined, {
    jointPositions: source.jointPositions,
    skeleton: {
      id: "registered",
      bones: source.skeleton.bones.filter(({ bone }) => bone !== "upperChest")
        .map((entry) => entry.parent === "upperChest" ? { ...entry, parent: "chest" } : entry),
    },
  });
  assert.ok(registered.restFrames.rightUpperArm?.abduction?.neutral);
  assert.equal(registered.skeleton.bones.some(({ bone }) => bone === "upperChest"), false);
  function resolve(rig: IHumanDerivedSkinRig, flexion: number) {
    const pose = AutoMovieGeometryKinematicsOperations.prepareResolvePose(
      rig.skeleton, rig.jointAxes, rig.restFrames,
    );
    return pose({ skeleton: rig.skeleton.id, root: null, joints: [
      { bone: "rightUpperArm", flexion, abduction: 0, twist: 0 },
    ] }).find(({ bone }) => bone === "rightLowerArm")!.worldPosition;
  }
  for (const flexion of [0, 90, 180]) {
    const a = resolve(source, flexion);
    const b = resolve(registered, flexion);
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 1e-12);
  }
});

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

test("the skin's body moves within the limits that motion reads", (): void => {
  const frames: Map<string, IAutoMovieHumanSegmentFrame> = createHumanSkinTubeFrames();
  const rig: IHumanDerivedSkinRig = deriveHumanSkinSkeleton(
    frames,
    deriveHumanJawRig(frames.get("eye")!.origin, createHumanSkinTubeFace().mouth),
  );
  for (const { bone, constraint } of rig.skeleton.bones)
    if (!["hips", "jaw", "leftEye", "rightEye"].includes(bone))
      assert.equal(constraint, DEFAULT_HUMANOID_ROM[bone]);
  // The turn that the joints of the trunk share, and the girdles that rise with the arms.
  assert.equal(rig.skeleton.sumLimits?.length, 1);
  assert.deepEqual(rig.skeleton.follows?.map(({ bone }) => bone), ["leftShoulder", "rightShoulder"]);
  // The shins that turn with their knees.
  assert.deepEqual(rig.skeleton.turns?.map(({ bone }) => bone), ["leftLowerLeg", "rightLowerLeg"]);
});

test("an oblique right wrist keeps its side and reflects its axial rotation", (): void => {
  const frames: Map<string, IAutoMovieHumanSegmentFrame> = createHumanSkinTubeFrames();
  frames.set("hand", {
    origin: [123, 956, 413],
    axes: [[0.8, 0, 0.6], [0, 1, 0], [-0.6, 0, 0.8]],
  });
  const rig: IHumanDerivedSkinRig = deriveHumanSkinSkeleton(
    frames,
    deriveHumanJawRig(frames.get("eye")!.origin, createHumanSkinTubeFace().mouth),
  );
  const resolve: ReturnType<typeof AutoMovieGeometryKinematicsOperations.prepareResolvePose> = AutoMovieGeometryKinematicsOperations.prepareResolvePose(
    rig.skeleton, rig.jointAxes, rig.restFrames,
  );
  const bones: IAutoMovieResolvedBone[] = resolve({ skeleton: rig.skeleton.id, root: null, joints: [] });
  for (const side of ["left", "right"] as const) {
    const sign: number = side === "right" ? 1 : -1;
    const hand: IAutoMovieResolvedBone = bones.find((bone: IAutoMovieResolvedBone): boolean => bone.bone === `${side}Hand`)!;
    assert.ok(Math.abs(hand.worldPosition.x - 0.123) < 1e-12);
    assert.ok(Math.abs(hand.worldPosition.y - 0.956) < 1e-12);
    assert.ok(Math.abs(hand.worldPosition.z - sign * 0.413) < 1e-12);
    // Rotate the local X axis into the observed sagittal and lateral axes.
    const { x, y, z, w } = hand.worldRotation;
    assert.ok(Math.abs(1 - 2 * (y * y + z * z) - 0.8) < 1e-12);
    assert.ok(Math.abs(2 * (x * z - y * w) - sign * 0.6) < 1e-12);
  }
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
    typeof AutoMovieGeometryKinematicsOperations.prepareResolvePose
  > = AutoMovieGeometryKinematicsOperations.prepareResolvePose(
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

test("scales the head pivot's offset below and behind the tragion with the head, in the median plane", (): void => {
  const shares: [number, number][] = [];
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
    const headOrigin = rig.jointPositions.get("head")!;
    const share: [number, number] = [
      (headOrigin[0] - bitragion[0] / 1000) / spanM,
      (headOrigin[1] - bitragion[1] / 1000) / spanM,
    ];
    assert.ok(share[0] < 0 && share[1] < 0, `scale ${scale}: ${share}`);
    assert.equal(headOrigin[2], 0);
    shares.push(share);
  }
  for (const share of shares.slice(1))
    for (let a: number = 0; a < 2; ++a)
      assert.ok(Math.abs(share[a]! - shares[0]![a]!) < 1e-12, `${share} vs ${shares[0]}`);
});

test("mirrors the sternoclavicular shoulder pivots across the median plane at every scale", (): void => {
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
    const rSh = rig.jointPositions.get("rightShoulder")!;
    const lSh = rig.jointPositions.get("leftShoulder")!;
    assert.ok(Math.abs(lSh[0] - rSh[0]) < 1e-12);
    assert.ok(Math.abs(lSh[1] - rSh[1]) < 1e-12);
    assert.ok(Math.abs(lSh[2] + rSh[2]) < 1e-12);
  }
});
