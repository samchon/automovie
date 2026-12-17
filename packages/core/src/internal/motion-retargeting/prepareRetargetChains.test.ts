import { nclose } from "@automovie/config";
import type {
  IAutoMovieHumanoidRetargetResult,
  IAutoMovieMotion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCoreMotionSampling } from "../../motion/interpolation/AutoMovieCoreMotionSampling";
import { AutoMovieCoreMotionRetargeting as Retarget } from "../../motion/retarget/AutoMovieCoreMotionRetargeting";
import type { IAutoMovieCoreMotionRetargetChains as Chains } from "../../motion/retarget/IAutoMovieCoreMotionRetargetChains";
import { prepareResolvePose } from "../pose-resolution/prepareResolvePose";
import { createRetargetContactRig } from "../test/engine/createRetargetContactRig";
import { retargetValidationFixture } from "../test/engine/retargetValidationFixture";

function frame(y: number, z: number = 0): IAutoMovieRigidTransform {
  return { position: { x: 0, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

test("the sampled foot slides, then holds the first slow grounded key", (): void => {
  const source: IAutoMovieSkeleton = createRetargetContactRig("source-rig", 1);
  const target: IAutoMovieSkeleton = createRetargetContactRig("target-rig", 1);
  const motion: IAutoMovieMotion = retargetValidationFixture.motion(0, [0, 0.49, 0.5, 0.9, 1]);
  // The same 4 mm displacement takes 10 ms during travel and 400 ms at rest.
  const travel: number[] = [0, 0.296, 0.3, 0.304, 0.304];
  for (const [i, key] of motion.keyframes.entries())
    key.pose.root = {
      translation: { x: 0, y: i >= 3 ? -0.001 : 0, z: travel[i]! },
      rotation: frame(0).rotation,
      scale: { x: 1, y: 1, z: 1 },
    };
  const resolve: ReturnType<typeof prepareResolvePose> = prepareResolvePose(target, {}, {});
  for (const plantSpeed of [undefined, 0]) {
    let reads: number = 0;
    const result: IAutoMovieHumanoidRetargetResult = Retarget.retargetHumanoidMotion({
      source, target, motion,
      sourceRestFrames: {}, targetRestFrames: {}, sourceJointAxes: {}, targetJointAxes: {},
      contacts: { plantSpeed, tolerance: 0.02, groundY(): number { ++reads; return 0; } },
    });
    assert.ok(result.success, JSON.stringify(result));
    const pose: ReturnType<typeof AutoMovieCoreMotionSampling.prepareSamplePose> =
      AutoMovieCoreMotionSampling.prepareSamplePose(result.value.motion);
    for (const i of [0, 1, 2, 3, 4, 4, 3, 2, 1, 0]) {
      const foot: IAutoMovieResolvedBone | undefined = resolve(pose(motion.keyframes[i]!.time))
        .find((bone: IAutoMovieResolvedBone): boolean => bone.bone === "leftFoot");
      assert.ok(foot);
      // One picometre covers the analytic IK and FK round trip.
      assert.ok(nclose(foot.worldPosition.z, plantSpeed === undefined && i >= 2 ? 0.3 : travel[i]!, 1e-12));
    }
    assert.equal(reads, 2 * travel.length);
  }
});

test("a stationary airborne tip cannot open a ground hold", (): void => {
  const bones: Chains.IBone[] = [
    { id: "hip", parent: null, rest: frame(1) },
    { id: "knee", parent: "hip", rest: frame(-0.5) },
    { id: "foot", parent: "knee", rest: frame(-0.5) },
  ];
  const ids: string[] = bones.map((bone: Chains.IBone): string => bone.id);
  const result: ReturnType<typeof Retarget.retargetChains> = Retarget.retargetChains({
    source: bones, target: bones, duration: 1, rate: 4,
    chains: [{ name: "leg", source: ids, target: ids }],
    operations: [{ type: "plant", chains: ["leg"], speed: 0.15, ground: 0, blend: 0 }],
    pose: (t: number): Chains.IPose => ({
      bones: [frame(t < 0.5 ? 1.03 : 1), frame(-0.5), frame(-0.5)],
    }),
  });
  assert.ok(result.success);
  assert.equal(result.value.plants.length, 1);
  assert.ok(nclose(result.value.plants[0]!.start, 0.5, 0));
  assert.ok(nclose(result.value.plants[0]!.end, 1, 0));
});

test("a shorter pelvis follows crouch proportions and absolute lift on every seek", (): void => {
  const props: Chains.IProps = {
    source: [{ id: "hips", parent: null, rest: frame(1.1) }],
    target: [{ id: "hips", parent: null, rest: frame(0.7) }],
    chains: [], duration: 1, operations: [],
    pose: (t: number): Chains.IPose => ({ bones: [frame(0.6 + t, t)] }),
  };
  for (const falloffHeight of [undefined, 1, -1, Infinity]) {
    const result: ReturnType<typeof Retarget.retargetChains> = Retarget.retargetChains({
      ...props,
      operations: [{
        type: "pelvis", source: "hips", target: "hips", horizontal: 0.5, vertical: 0.8,
        floor: { sourceHeight: 1, targetHeight: 0.6, falloffHeight },
      }],
    });
    if (falloffHeight !== undefined && !(falloffHeight > 0 && Number.isFinite(falloffHeight))) {
      assert.ok(!result.success);
      continue;
    }
    assert.ok(result.success);
    // A half crouch leaves 30 cm clearance plus 10 cm pelvis offset.
    // Half falloff blends that 40 cm height with 20 cm absolute height.
    for (const t of [0, 0.5, 1, 1, 0.5, 0]) {
      const hips: IAutoMovieRigidTransform = result.value.at(t).bones[0]!;
      assert.ok(nclose(hips.position.y, t === 0 ? (falloffHeight ? 0.3 : 0.4) : t + 0.2, 1e-12));
      assert.ok(nclose(hips.position.z, t / 2, 0));
    }
  }
});
