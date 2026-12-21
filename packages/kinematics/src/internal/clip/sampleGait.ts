import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryTransform,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieFormationPoseTake,
  IAutoMovieGait,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieResult,
  IAutoMovieTransform,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { phaseEase } from "./phaseEase";

export function sampleGait(
  [skeleton, gait, samples]: [string, IAutoMovieGait, number],
): IAutoMovieResult<IAutoMovieFormationPoseTake, Registry.IRelative<string>, null> {
  if (!Number.isSafeInteger(samples) || samples <= 0 || samples >= 0x1_0000_0000 || gait.period <= 0)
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
      if (control && (control.x1 < 0 || control.x1 > 1 || control.x2 < 0 || control.x2 > 1))
        return motionFailure("motion.gait", "range", key, "finite controls with time coordinates in [0,1]",
          "The easing curve does not define a monotone time.", ["limbs", i]);
  }
  const poses: IAutoMoviePose[] = [];
  for (let i: number = 0; i < samples; i++) {
    const phase: number = i / samples;
    const joints: Map<AutoMovieHumanoidBone, IAutoMovieJointPose> = new Map();
    for (const limb of gait.limbs) {
      const { duty, bone, axis = "flexion", neutral = 0, amplitude } = limb;
      const shifted: number = phase + (limb.phase % 1);
      const u: number = shifted - Math.floor(shifted);
      const ratio: number = u < duty
        ? 1 - 2 * phaseEase(limb.stanceEasing, limb.stanceBezier, u / duty)
        : 2 * phaseEase(limb.swingEasing, limb.swingBezier, (u - duty) / (1 - duty)) - 1;
      const joint: IAutoMovieJointPose = joints.get(bone) ?? { bone, flexion: null, abduction: null, twist: null };
      const value: number = neutral + amplitude * ratio;
      joint[axis] = value;
      // Reject binary64 overflow in computed gait joint angle.
      if (Math3.overflowsBinary64(value)) return motionFailure("motion.gait", "range", bone,
        "representable joint angles", "A swing exceeds the numeric domain.");
      joints.set(bone, joint);
    }
    let root: IAutoMovieTransform | null = null;
    if (gait.rootBob) {
      const bob: NonNullable<IAutoMovieGait["rootBob"]> = gait.rootBob;
      root = AutoMovieGeometryTransform.identity();
      root.translation.y = bob.center + bob.amplitude * Math.sin(2 * Math.PI * (phase + bob.phase % 1));
      // Reject binary64 overflow in computed root bob height.
      if (Math3.overflowsBinary64(root.translation.y)) return motionFailure("motion.gait", "range", i,
        "a finite root displacement", "The root bob cannot be represented.", ["rootBob"]);
    }
    poses.push({ skeleton, root, joints: [...joints.values()] });
  }
  return { success: true, value: { gait: gait.name, periodSeconds: gait.period, poses } };
}
