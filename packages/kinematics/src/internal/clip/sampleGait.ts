import {
  AutoMovieGeometryTransform,
  AutoMovieGeometryMath as Math3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieFormationPoseTake,
  IAutoMovieGait,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieResult,
  IAutoMovieTransform,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { phaseEase } from "./phaseEase";

export function sampleGait(
  [skeleton, gait, samples]: [string, IAutoMovieGait, number],
): IAutoMovieResult<IAutoMovieFormationPoseTake, Registry.IRelative<string>, null> {
  if (
    !Number.isSafeInteger(samples) ||
    samples <= 0 ||
    samples >= 0x1_0000_0000 ||
    gait.period <= 0
  )
    return motionFailure("motion.gait", "range", samples, "a positive sample count and period",
      "The requested gait cycle cannot be represented.");
  const channels: Set<string> = new Set();
  for (const [i, limb] of gait.limbs.entries()) {
    const key: string = limb.bone + "." + (limb.axis ?? "flexion");
    if (channels.has(key)) return motionFailure("motion.gait", "duplicate", key,
      "one writer for each joint axis", "This channel already has a gait driver.", ["limbs", i]);
    channels.add(key);
    if (limb.duty <= 0 || limb.duty >= 1)
      return motionFailure("motion.gait", "range", key, "a finite swing and an interior duty fraction",
        "The limb has no finite stance and swing.", ["limbs", i]);
    for (const control of [limb.stanceBezier, limb.swingBezier])
      if (
        control &&
        (control.x1 < 0 ||
        control.x1 > 1 ||
        control.x2 < 0 ||
        control.x2 > 1)
      )
        return motionFailure("motion.gait", "range", key, "finite controls with time coordinates in [0,1]",
          "The easing curve does not define a monotone time.", ["limbs", i]);
  }
  const boneSlots = new Map<AutoMovieHumanoidBone, number>();
  const bones: AutoMovieHumanoidBone[] = [];
  const drivers: {
    readonly slot: number;
    readonly duty: number;
    readonly axis: "flexion" | "abduction" | "twist";
    readonly neutral: number;
    readonly amplitude: number;
    readonly phaseMod: number;
    readonly stanceEasing: IAutoMovieGait["limbs"][number]["stanceEasing"];
    readonly stanceBezier: IAutoMovieGait["limbs"][number]["stanceBezier"];
    readonly swingEasing: IAutoMovieGait["limbs"][number]["swingEasing"];
    readonly swingBezier: IAutoMovieGait["limbs"][number]["swingBezier"];
  }[] = new Array(gait.limbs.length);
  for (let idx = 0; idx < gait.limbs.length; ++idx) {
    const limb = gait.limbs[idx]!;
    let slot = boneSlots.get(limb.bone);
    if (slot === undefined) {
      slot = bones.length;
      boneSlots.set(limb.bone, slot);
      bones.push(limb.bone);
    }
    drivers[idx] = {
      slot,
      duty: limb.duty,
      axis: limb.axis ?? "flexion",
      neutral: limb.neutral ?? 0,
      amplitude: limb.amplitude,
      phaseMod: limb.phase % 1,
      stanceEasing: limb.stanceEasing,
      stanceBezier: limb.stanceBezier,
      swingEasing: limb.swingEasing,
      swingBezier: limb.swingBezier,
    };
  }
  const boneCount = bones.length;
  const driverCount = drivers.length;
  const poses: IAutoMoviePose[] = new Array<IAutoMoviePose>(samples);
  const bob = gait.rootBob;
  const bobPhaseMod = bob ? bob.phase % 1 : 0;
  for (let i: number = 0; i < samples; i++) {
    const phase: number = i / samples;
    const joints: IAutoMovieJointPose[] = new Array<IAutoMovieJointPose>(
      boneCount,
    );
    for (let b = 0; b < boneCount; ++b)
      joints[b] =
        { bone: bones[b]!, flexion: null, abduction: null, twist: null };
    for (let d = 0; d < driverCount; ++d) {
      const limb = drivers[d]!;
      const shifted: number = phase + limb.phaseMod;
      const u: number = shifted - Math.floor(shifted);
      const ratio: number = u < limb.duty
        ? 1 - 2 * phaseEase(limb.stanceEasing, limb.stanceBezier, u / limb.duty)
        : 2 * phaseEase(limb.swingEasing, limb.swingBezier, (u - limb.duty) / (1 - limb.duty)) - 1;
      const value: number = limb.neutral + limb.amplitude * ratio;
      // Reject binary64 overflow in computed gait joint angle.
      if (Math3.overflowsBinary64(value)) return motionFailure("motion.gait", "range", bones[limb.slot]!,
        "representable joint angles", "A swing exceeds the numeric domain.");
      joints[limb.slot]![limb.axis] = value;
    }
    let root: IAutoMovieTransform | null = null;
    if (bob) {
      root = AutoMovieGeometryTransform.identity();
      root.translation.y =
        bob.center + bob.amplitude * Math.sin(2 * Math.PI * (phase + bobPhaseMod));
      // Reject binary64 overflow in computed root bob height.
      if (Math3.overflowsBinary64(root.translation.y)) return motionFailure("motion.gait", "range", i,
        "a finite root displacement", "The root bob cannot be represented.", ["rootBob"]);
    }
    poses[i] = { skeleton, root, joints };
  }
  return {
    success: true,
    value: { gait: gait.name, periodSeconds: gait.period, poses },
  };
}
