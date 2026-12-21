import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom, AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMovieMotionHumanPartPoseKeys,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionPhasesSpan,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import type { IHumanAction } from "./IHumanAction";
import { poseKeys } from "./poseKeys";
import { prepareTrunkPivot } from "./prepareTrunkPivot";
import { resolveFrame } from "./resolveFrame";

type Result = IAutoMovieResult<NonNullable<ReturnType<typeof poseKeys>>, IAutoMovieCompilerFinding, null>;
type Angles = IAutoMovieMotionHumanPosture["joints"];

/** Bind the two minimum-jerk ramps and the peak joint angles once per occurrence. */
export function prepareTrunk(
  part: Extract<IHumanAction.Part, { type: "trunkTurn" | "trunkLean" | "trunkCrouch" | "add" }>,
  times: ReadonlyMap<string, number>,
  root: Frame,
  entered: readonly IAutoMovieJointPose[],
  rig: IRig,
): Result {
  const { start, end, rise, fall, peak = 1 } = part.props;
  const a: number = times.get(start) ?? NaN;
  const b: number = times.get(end) ?? NaN;
  const fail = (kind: string, reason: string): Result => motionFailure("motion.trunk", kind, part.type,
    "a timed spinal movement within the bound joint ranges", reason);
  function ramp(value: number | IAutoMovieMotionPhasesSpan | undefined, opening: boolean): number {
    if (typeof value === "object") {
      const from: number = times.get(value.start) ?? NaN;
      const to: number = times.get(value.end) ?? NaN;
      if (opening && from === a) return to;
      if (!opening && to === b) return from;
      value = to - from;
    }
    const length: number = value ?? (b - a) / 10;
    if (length > 0 && (opening ? a + length === a : b - length === b)) return NaN;
    return opening ? a + length : b - length;
  }
  const full: number = ramp(rise, true), release: number = ramp(fall, false);
  if (!(Number.isFinite(b - a) && a < b && a <= full && full <= release && release <= b))
    return fail("timing", "The turn or inclination has no ordered ramp and hold times.");
  if (typeof peak !== "number" || !(peak >= 0 && peak <= 1))
    return fail("parameter", "The peak needs a resolved weight in [0,1].");
  const entry = new Map(entered.map((joint) => [joint.bone, joint]));
  const angles: Angles = {};
  const baseline: Angles = {};
  const bones: Bone[] = [];
  function range(bone: Bone, axis: "twist" | "flexion") {
    const item = rig.skeleton?.bones.find((row) => row.bone === bone);
    if (!item) return null;
    const limit = item.constraint ?? (rig.human ? AutoMovieHumanDefaultHumanoidRom[bone] : undefined);
    if (limit?.swingTwist || (axis === "twist" && limit?.twistFlexed)) return null;
    return limit?.[axis];
  }
  // The first joint's feasible interval is its own travel intersected with
  // what the second joint can leave it. See 2765abcd37 trunk-pose/
  // prepareHumanTrunkPoseTwist.ts and prepareHumanTrunkPoseDistribute.ts.
  function split(axis: "twist" | "flexion", delta: number, fraction: number): boolean {
    const one = range("spine", axis), two = range("chest", axis);
    if (!one || !two) return false;
    const x = entry.get("spine")?.[axis] ?? 0, y = entry.get("chest")?.[axis] ?? 0;
    const total: number = x + y + delta;
    if (!(total >= one.min + two.min && total <= one.max + two.max)) return false;
    const first: number = Math.max(one.min, total - two.max, Math.min(one.max, total - two.min, x + fraction * delta));
    set("spine", axis, first);
    set("chest", axis, total - first);
    return true;
  }
  function set(bone: Bone, axis: "twist" | "flexion", value: number): void {
    const prior = entry.get(bone);
    angles[bone] = [axis === "flexion" ? value : prior?.flexion ?? 0, prior?.abduction ?? 0,
      axis === "twist" ? value : prior?.twist ?? 0];
    bones.push(bone);
  }
  let pitch = 0, shift = 0, knee = 0, ankle = 0, drop = 0;
  if (part.type === "add") {
    // On an independent channel a minimum-jerk blend is a convex
    // combination of the entered and peak poses. Box limits therefore
    // need only two checks, regardless of the number of displayed frames.
    for (const bone of rig.parents.keys()) {
      const delta = part.props.angles[bone];
      if (!delta) continue;
      const item = rig.skeleton?.bones.find((row) => row.bone === bone);
      const limits = item?.constraint ?? (rig.human ? AutoMovieHumanDefaultHumanoidRom[bone] : undefined);
      if (!item || limits?.swingTwist || limits?.twistFlexed)
        return fail("service", "A coupled addition needs a constrained path.");
      const from: [number, number, number] = [0, 0, 0];
      const to: [number, number, number] = [0, 0, 0];
      const initial = entry.get(bone);
      for (const [i, axis] of (["flexion", "abduction", "twist"] as const).entries()) {
        const amount = delta[i];
        if (typeof amount !== "number" || !Number.isFinite(amount))
          return fail("service", "A joint addition needs resolved clinical angles.");
        const origin = initial?.[axis] ?? AutoMovieHumanoidRestFrame[bone]?.[axis]?.neutral ?? 0;
        const target = origin + peak * amount;
        const bound = limits?.[axis];
        if (!Number.isFinite(target) || (limits && (bound
          ? Math.min(origin, target) < bound.min || Math.max(origin, target) > bound.max
          : origin !== 0 || target !== 0))) return fail("range", "The joint addition exceeds its clinical range.");
        from[i] = origin;
        to[i] = target;
      }
      baseline[bone] = from;
      angles[bone] = to;
      bones.push(bone);
    }
    if (bones.length !== Object.keys(part.props.angles).length)
      return fail("reference", "The added joint is missing from the rig.");
  } else if (part.type === "trunkTurn") {
    const { by, righting, share } = part.props;
    if (share === "hips") return fail("service", "This turn needs a planted pivot.");
    let degrees: number;
    if (by.type === "yaw") {
      if (typeof by.degrees !== "number") return fail("service", "This turn needs a resolved yaw.");
      degrees = by.degrees;
    } else {
      function stationary(target: Target): boolean {
        if (target.type === "aimed") return stationary(target.at) && stationary(target.toward) && stationary(target.roll);
        if (target.type === "offset") return stationary(target.of);
        if (target.type === "proportional") return stationary(target.of) && (!target.toward || stationary(target.toward));
        return target.type === "world";
      }
      if (!stationary(by.target) || !rig.skeleton || !rig.resolve)
        return fail("service", "A moving target needs a live carrier.");
      const posed = rig.resolve({ skeleton: rig.skeleton.id, root: null, joints: [...entered] });
      const hips = posed[Index.hips];
      if (!hips) return fail("reference", "A turn toward a target needs a pelvis frame.");
      const target = resolveFrame({ id: rig.skeleton.id, root, bones: posed, frames: [] }, by.target,
        (id) => motionFailure("motion.trunk", "reference", id, "a fixed target", "Missing target frame."));
      if (!target.success) return target;
      const local = Rigid.prepareRelative(Rigid.prepareCompose(root)(Rigid.bone(hips)))(target.value);
      if (!(Math.hypot(local.position.x, local.position.z) > 0))
        return fail("range", "A point on the hip axis does not determine a heading.");
      degrees = V.heading(local.position);
      if (by.most !== undefined) {
        if (!(by.most > 0 && Number.isFinite(by.most))) return fail("range", "Invalid turn limit.");
        degrees = Math.sign(degrees) * Math.min(Math.abs(degrees), by.most);
      }
    }
    const initial: number = by.type === "target" || by.from === "hips"
      ? (entry.get("spine")?.twist ?? 0) + (entry.get("chest")?.twist ?? 0) : 0;
    const delta: number = (degrees - initial) * peak;
    // ITurn declares a 40:60 spinal split, with equal head righting.
    if (!split("twist", delta, 0.4)) return fail("range", "The spine cannot supply the requested yaw.");
    if (righting) for (const bone of ["neck", "head"] as const) {
      const limit = range(bone, "twist");
      if (!limit) return fail("reference", "Head righting needs the neck and head twist limits.");
      const target: number = (entry.get(bone)?.twist ?? 0) - delta / 2;
      set(bone, "twist", Math.min(limit.max, Math.max(limit.min, target)));
    }
  } else {
    let angle: number;
    let share: "hips" | "spine" | "rhythm" = "rhythm";
    if (part.type === "trunkLean") {
      const p = part.props;
      if (p.recoil !== undefined && !(p.recoil > 0 && Number.isFinite(p.recoil) && p.share === "hips" &&
          typeof p.angle === "number" && peak > 0 && full > a && p.toward?.type === "heading"))
        return fail("range", "A recoil needs a positive speed, a hip angle and time to brake.");
      if (p.toward?.type !== "heading" || (p.toward.azimuth !== 0 && Math.abs(p.toward.azimuth) !== 180) ||
          p.within?.length || p.prepares || p.share === "ankles" ||
          (p.angle !== undefined && typeof p.angle !== "number") ||
          (p.shift !== undefined && typeof p.shift !== "number"))
        return fail("service", "The lean needs an additional goal, direction or lead solve.");
      if (!(p.angle === undefined ? p.shift !== undefined : p.angle > 0))
        return fail("parameter", "Supply a positive lean angle or a weight shift.");
      const sign: number = p.toward.azimuth === 0 ? 1 : -1;
      angle = sign * (p.angle ?? 0) * peak;
      shift = sign * (p.shift ?? 0) * peak;
      share = p.share ?? "rhythm";
    } else {
      const { depth, back, pitch: requested, prepares, legs } = part.props;
      if (back !== undefined || prepares || legs)
        return fail("service", "The crouch needs a measured depth or a different plant.");
      if (!(requested >= 0)) return fail("range", "Invalid pitch angle.");
      if (typeof depth === "object" && "type" in depth) {
        if (typeof depth.degrees !== "number" || depth.heels === "up")
          return fail("service", "The crouch needs a measured depth or a different plant.");
        if (!(depth.degrees > 0)) return fail("range", "Invalid knee angle.");
        knee = depth.degrees * peak;
        // Hyodo et al. 2017, Braz J Phys Ther 21:159. Flat-heel shank tilt
        // follows 2765abcd37 trunk-pose/prepareHumanTrunkPoseKneeAngles.ts.
        ankle = Math.min(28, range("leftFoot", "flexion")?.max ?? NaN,
          range("rightFoot", "flexion")?.max ?? NaN) * peak;
      } else {
        let metres = typeof depth === "number" ? depth : depth.metres ?? 0;
        if (typeof depth === "object") {
          if (depth.person !== undefined || depth.factor !== undefined || depth.radii !== undefined)
            return fail("service", "The crouch needs the performer's own measured lengths.");
          for (const name of Object.keys(depth.shares ?? {}) as (keyof NonNullable<typeof depth.shares>)[]) {
            const share = depth.shares?.[name];
            if (!share) continue;
            const length = rig.measures?.get(name);
            if (length === undefined) return fail("reference", "A requested crouch measurement is absent.");
            metres += share * length;
          }
        }
        if (!(metres >= 0 && metres < Infinity)) return fail("range", "Invalid hip drop.");
        drop = metres * peak;
      }
      angle = requested * peak;
    }
    // Esola et al. 1996, Spine 21:71. The remaining 36% goes to the
    // lumbar and thoracic joints in the ILean rhythm's 28:8 ratio.
    pitch = share === "spine" ? 0 : share === "rhythm" && angle > 0 ? 0.64 * angle : angle;
    if (angle !== pitch && !split("flexion", angle - pitch, 28 / 36))
      return fail("range", "The spine cannot supply the requested inclination.");
  }
  const instants = Array.from(new Set([a, full, release, b]), (filmSecond) => ({ filmSecond, name: String(filmSecond) }));
  const keys: IAutoMovieMotionHumanPartPoseKeys.IKey<string>[] = instants.map(({ filmSecond, name }) => ({
    time: name, posture: { root: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, roll: 0, limbs: {},
      joints: filmSecond >= full && filmSecond <= release ? angles : baseline },
  }));
  const track = poseKeys({ instants }, { frame: "entry",
    channels: part.type === "add" ? ["trunk", "head", "leftArm", "rightArm", "leftHand", "rightHand", "leftLeg", "rightLeg"]
      : ["trunk", "head"], keys },
    root, entered, bones, Sampling.prepareMinimumJerk());
  if (!track || [...track.rates.values()].some((rate) => !Number.isFinite(rate)))
    return fail("range", "The joint curve has no representable rate.");
  if (pitch === 0 && shift === 0 && knee === 0 && drop === 0) return { success: true, value: track };
  return prepareTrunkPivot(track, root, entered, rig, full, release, pitch, shift, knee, ankle, drop,
    part.type === "trunkLean" ? part.props.recoil : undefined);
}
