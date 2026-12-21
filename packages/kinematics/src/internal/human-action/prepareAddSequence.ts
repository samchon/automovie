import { AutoMovieGeometryMotionSampling as Sampling } from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Rom, AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import type { IHumanAction } from "./IHumanAction";
import type { poseKeys } from "./poseKeys";
import { prepareTrunk } from "./prepareTrunk";

type Add = Extract<IHumanAction.Part, { type: "add" }>;
type Keys = Omit<NonNullable<ReturnType<typeof poseKeys>>, "jointRates">;

interface IPulse {
  readonly start: number;
  readonly full: number;
  readonly release: number;
  readonly end: number;
  readonly deltas: ReadonlyMap<Bone, readonly [number, number, number]>;
}

/**
 * Merge overlapping additive joint pulses inside one action into one
 * continuous additive channel track, verifying clinical limits at every knot.
 */
export function prepareAddSequence(
  parts: readonly IHumanAction.Part[],
  times: ReadonlyMap<string, number>,
  root: Frame,
  entered: readonly IAutoMovieJointPose[],
  rig: IRig,
): (IAutoMovieResult<Keys, IAutoMovieCompilerFinding, null> & { first?: Add }) | undefined {
  const adds = parts.filter((part): part is Add => part.type === "add");
  if (adds.length < 2) return;
  const pulses: IPulse[] = [];
  const allBones = new Set<Bone>();
  const { share, rate } = Sampling.prepareMinimumJerk();
  for (const part of adds) {
    const validated = prepareTrunk(part, times, root, entered, rig);
    if (!validated.success) return validated;
    const { start, end, rise, fall, peak = 1, angles } = part.props;
    const a = times.get(start)!;
    const b = times.get(end)!;
    function ramp(value: number | { readonly start: string; readonly end: string } | undefined, opening: boolean): number {
      if (typeof value === "object") {
        const from = times.get(value.start)!;
        const to = times.get(value.end)!;
        if (opening && from === a) return to;
        if (!opening && to === b) return from;
        value = to - from;
      }
      const length = value ?? (b - a) / 10;
      return opening ? a + length : b - length;
    }
    const full = ramp(rise, true);
    const release = ramp(fall, false);
    const scale = peak as number;
    const deltas = new Map<Bone, readonly [number, number, number]>();
    for (const bone of rig.parents.keys()) {
      const delta = angles[bone];
      if (!delta) continue;
      deltas.set(bone, [scale * (delta[0] as number), scale * (delta[1] as number), scale * (delta[2] as number)]);
      allBones.add(bone);
    }
    pulses.push({ start: a, full, release, end: b, deltas });
  }
  // Only activate when at least two pulses overlap on the same bone.
  let overlaps = false;
  outer: for (let i = 0; i < pulses.length; ++i) {
    for (let j = i + 1; j < pulses.length; ++j) {
      const x = pulses[i]!, y = pulses[j]!;
      if (x.start < y.end && y.start < x.end) {
        for (const bone of x.deltas.keys())
          if (y.deltas.has(bone)) { overlaps = true; break outer; }
      }
    }
  }
  if (!overlaps) return;

  const knots = [...new Set(pulses.flatMap((p) => [p.start, p.full, p.release, p.end]))].sort((a, b) => a - b);
  const start = knots[0]!;
  const end = knots.at(-1)!;
  const entry = new Map(entered.map((joint) => [joint.bone, joint]));
  const bones = [...allBones];
  const baseAngles = new Map<Bone, readonly [number, number, number]>();
  for (const bone of bones) {
    const initial = entry.get(bone);
    const rest = AutoMovieHumanoidRestFrame[bone];
    baseAngles.set(bone, [
      initial?.flexion ?? rest?.flexion?.neutral ?? 0,
      initial?.abduction ?? rest?.abduction?.neutral ?? 0,
      initial?.twist ?? rest?.twist?.neutral ?? 0,
    ]);
  }
  function weight(pulse: IPulse, t: number): number {
    if (t <= pulse.start || t >= pulse.end) return 0;
    if (t < pulse.full) return share((t - pulse.start) / (pulse.full - pulse.start));
    if (t <= pulse.release) return 1;
    return 1 - share((t - pulse.release) / (pulse.end - pulse.release));
  }
  function sampleJoints(t: number): { bone: Bone; flexion: number; abduction: number; twist: number }[] {
    return bones.map((bone) => {
      const origin = baseAngles.get(bone)!;
      let flexion = origin[0], abduction = origin[1], twist = origin[2];
      for (const pulse of pulses) {
        const delta = pulse.deltas.get(bone);
        if (!delta) continue;
        const w = weight(pulse, t);
        if (w === 0) continue;
        flexion += w * delta[0];
        abduction += w * delta[1];
        twist += w * delta[2];
      }
      return { bone, flexion, abduction, twist };
    });
  }
  // Check clinical ROM at every knot (and interval midpoint for non-aligned overlaps).
  const checks: number[] = [...knots];
  for (let i = 1; i < knots.length; ++i) checks.push((knots[i - 1]! + knots[i]!) / 2);
  for (const t of checks) {
    for (const joint of sampleJoints(t)) {
      const item = rig.skeleton?.bones.find((row) => row.bone === joint.bone);
      const limits = item?.constraint ?? (rig.human ? Rom[joint.bone] : undefined);
      if (!limits) continue;
      for (const axis of ["flexion", "abduction", "twist"] as const) {
        const value = joint[axis]!;
        const bound = limits[axis];
        if (!Number.isFinite(value) || (bound ? value < bound.min || value > bound.max : value !== 0))
          return motionFailure("motion.trunk", "range", "add",
            "a timed spinal movement within the bound joint ranges",
            "The combined joint additions exceed the clinical range.");
      }
    }
  }
  const rates = new Map<Bone, number>();
  const peakRate = rate(0.5) * (Math.PI / 180);
  for (const pulse of pulses) {
    const riseSpan = pulse.full > pulse.start ? pulse.full - pulse.start : Infinity;
    const fallSpan = pulse.end > pulse.release ? pulse.end - pulse.release : Infinity;
    const inv = Math.max(1 / riseSpan, 1 / fallSpan);
    for (const [bone, delta] of pulse.deltas) {
      const travel = Math.abs(delta[0]) + Math.abs(delta[1]) + Math.abs(delta[2]);
      rates.set(bone, (rates.get(bone) ?? 0) + travel * peakRate * inv);
    }
  }
  const keys: Keys = {
    start, end, times: knots, speed: 0, spin: 0, rates, relative: true, neutral: true,
    directTurn: () => true,
    read(second: number) {
      const clamped = Math.max(start, Math.min(end, second));
      return { joints: sampleJoints(clamped), frame: null };
    },
  };
  return { success: true, value: keys, first: adds[0] };
}
