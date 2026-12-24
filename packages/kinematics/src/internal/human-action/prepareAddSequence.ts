import { AutoMovieGeometryMotionSampling as Sampling } from "@automovie/geometry";
import {
  AutoMovieHumanoidRestFrame,
  AutoMovieHumanDefaultHumanoidRom as Rom,
} from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import type { IHumanAction } from "./IHumanAction";
import type { poseKeys } from "./poseKeys";
import { prepareTrunk } from "./prepareTrunk";

/**
 * Merge overlapping additive joint pulses inside one action into one
 * continuous additive channel track, verifying clinical limits at every knot.
 * A repeated addition is a run of pulses, each a minimum-jerk swing.
 */
export function prepareAddSequence(
  parts: readonly IHumanAction.Part[],
  times: ReadonlyMap<string, number>,
  root: Frame,
  entered: readonly IAutoMovieJointPose[],
  rig: IRig,
): (IAutoMovieResult<Keys, IAutoMovieCompilerFinding, null> & { first?: Add }) | undefined {
  const adds = parts.filter((part): part is Add => part.type === "add");
  const repeated = adds.some((part) => part.props.repeat);
  if (adds.length < 2 && !repeated) return;
  const pulses: IPulse[] = [];
  const allBones = new Set<Bone>();
  const { share, rate } = Sampling.prepareMinimumJerk();
  for (const part of adds) {
    const validated = prepareTrunk(part, times, root, entered, rig);
    if (!validated.success) return validated;
    const { start, end, rise, fall, peak = 1, angles, repeat } = part.props;
    const a = times.get(start)!;
    const b = times.get(end)!;
    if (repeat && (rise !== undefined || fall !== undefined))
      return motionFailure("motion.trunk", "parameter", "add", "a repeated addition without ramps",
        "The swings of a repeated addition fill its window, so it states no rise and no fall.",
        [rise !== undefined ? "rise" : "fall"]);
    function ramp(
      value: number | { readonly start: string; readonly end: string } | undefined,
      opening: boolean,
    ): number {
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
    const scale = peak as number;
    /** The added angles at a signed share of their size. */
    function scaled(size: number): IPulse["deltas"] {
      const deltas = new Map<Bone, readonly [number, number, number]>();
      for (const bone of rig.parents.keys()) {
        const delta = angles[bone];
        if (!delta) continue;
        const weight = size * scale;
        deltas.set(bone, [
          weight * (delta[0] as number),
          weight * (delta[1] as number),
          weight * (delta[2] as number),
        ]);
        allBones.add(bone);
      }
      return deltas;
    }
    if (!repeat) {
      pulses.push({
        start: a,
        full: ramp(rise, true),
        release: ramp(fall, false),
        end: b,
        deltas: scaled(1),
      });
      continue;
    }
    // The joints rest at every turn. An opposite swing crosses the start at
    // speed, because the pulse of one side falls while the other's rises.
    const { count, opposite, keep = 1 } = repeat;
    const at = (turns: number): number => turns === count
      ? b
      : a + (b - a) * (turns / count);
    let size = 1;
    for (let i = 0; i < count; ++i, size *= keep) {
      if (!opposite) {
        const turn = at(i + 0.5);
        pulses.push({
          start: at(i),
          full: turn,
          release: turn,
          end: at(i + 1),
          deltas: scaled(size),
        });
        continue;
      }
      const out = at(i + 0.25), back = at(i + 0.75);
      pulses.push(
        {
          start: i === 0 ? a : at(i - 0.25),
          full: out,
          release: out,
          end: back,
          deltas: scaled(size),
        },
        {
          start: out,
          full: back,
          release: back,
          end: i === count - 1 ? b : at(i + 1.25),
          deltas: scaled(-size),
        },
      );
    }
  }
  // Pulses that share no joint at one time are independent tracks.
  let overlaps = repeated;
  outer: for (let i = 0; !overlaps && i < pulses.length; ++i) {
    for (let j = i + 1; j < pulses.length; ++j) {
      const x = pulses[i]!, y = pulses[j]!;
      if (x.start < y.end && y.start < x.end) {
        for (const bone of x.deltas.keys())
          if (y.deltas.has(bone)) {
          overlaps = true;
          break outer; }
      }
    }
  }
  if (!overlaps) return;

  const knots = [...new Set(pulses.flatMap((p) => [p.start, p.full, p.release, p.end]))].sort(
    (a, b) => a - b,
  );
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
    if (t < pulse.full)
      return share((t - pulse.start) / (pulse.full - pulse.start));
    if (t <= pulse.release) return 1;
    return 1 - share((t - pulse.release) / (pulse.end - pulse.release));
  }
  function sampleJoints(
    t: number,
  ): { bone: Bone; flexion: number; abduction: number; twist: number }[] {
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
  for (let i = 1; i < knots.length; ++i)
    checks.push((knots[i - 1]! + knots[i]!) / 2);
  for (const t of checks) {
    for (const joint of sampleJoints(t)) {
      const item = rig.skeleton?.bones.find((row) => row.bone === joint.bone);
      const limits = item?.constraint ??
        (rig.human ? Rom[joint.bone] : undefined);
      if (!limits) continue;
      for (const axis of ["flexion", "abduction", "twist"] as const) {
        const value = joint[axis]!;
        const bound = limits[axis];
        if (
          !Number.isFinite(value) ||
          (bound ? value < bound.min || value > bound.max : value !== 0)
        )
          return motionFailure("motion.trunk", "range", "add",
            "a timed spinal movement within the bound joint ranges",
            "The combined joint additions exceed the clinical range.");
      }
    }
  }
  const rates = new Map<Bone, number>();
  const peakRate = rate(0.5) * (Math.PI / 180);
  // Ramps add up only while they run together, so bound each knot interval.
  for (let i = 1; i < knots.length; ++i) {
    const from = knots[i - 1]!, to = knots[i]!;
    const together = new Map<Bone, number>();
    for (
      const { start: opening, full, release, end: closing, deltas } of
      pulses
    ) {
      const span = opening <= from && to <= full
        ? full - opening
        : release <= from && to <= closing
          ? closing - release
          : undefined;
      if (span === undefined) continue;
      for (const [bone, delta] of deltas) {
        const travel = Math.abs(delta[0]) +
          Math.abs(delta[1]) +
          Math.abs(delta[2]);
        together.set(
          bone,
          (together.get(bone) ?? 0) + travel * peakRate / span,
        );
      }
    }
    for (const [bone, speed] of together)
      rates.set(bone, Math.max(rates.get(bone) ?? 0, speed));
  }
  const keys: Keys = {
    start,
    end,
    times: knots,
    speed: 0,
    spin: 0,
    rates,
    relative: true,
    neutral: true,
    directTurn: () => true,
    read(second: number) {
      const clamped = Math.max(start, Math.min(end, second));
      return { joints: sampleJoints(clamped), frame: null };
    },
  };
  return { success: true, value: keys, first: adds[0] };
}
type Add = Extract<IHumanAction.Part, { type: "add" }>;

type Keys = Omit<NonNullable<ReturnType<typeof poseKeys>>, "jointRates">;

interface IPulse {
  readonly start: number;
  readonly full: number;
  readonly release: number;
  readonly end: number;
  readonly deltas: ReadonlyMap<Bone, readonly [number, number, number]>;
}
