import type { IGeneralJerkProfile } from "./IGeneralJerkProfile";
import type { IPathSample } from "./IPathSample";

/**
 * Third-order 7-phase Ruckig profile verification and exact piecewise integration.
 *
 * Adapted from pantor/ruckig@14c9814ff0 include/ruckig/profile.hpp:30-40,171-275 (MIT).
 */

export type ControlSigns = "UDDU" | "UDUD";
export type ReachedLimits =
  | "ACC0_ACC1_VEL"
  | "VEL"
  | "ACC0"
  | "ACC1"
  | "ACC0_ACC1"
  | "ACC0_VEL"
  | "ACC1_VEL"
  | "NONE";

const V_EPS = 1e-12;
const A_EPS = 1e-12;
const J_EPS = 1e-12;
const P_PRECISION = 1e-8;
const V_PRECISION = 1e-8;
const A_PRECISION = 1e-10;
const T_MAX = 1e12;

/** Mutable working buffer for Ruckig Step 1/Step 2 candidate verification. */
export interface IProfileDraft {
  readonly t: [number, number, number, number, number, number, number];
  readonly tSum: [number, number, number, number, number, number, number];
  readonly j: [number, number, number, number, number, number, number];
  readonly a: [number, number, number, number, number, number, number, number];
  readonly v: [number, number, number, number, number, number, number, number];
  readonly p: [number, number, number, number, number, number, number, number];
  pf: number;
  vf: number;
  af: number;
  direction: "up" | "down";
}

export function createProfileDraft(
  p0: number,
  v0: number,
  a0: number,
  pf: number,
  vf: number,
  af: number,
): IProfileDraft {
  return {
    t: [0, 0, 0, 0, 0, 0, 0],
    tSum: [0, 0, 0, 0, 0, 0, 0],
    j: [0, 0, 0, 0, 0, 0, 0],
    a: [a0, 0, 0, 0, 0, 0, 0, 0],
    v: [v0, 0, 0, 0, 0, 0, 0, 0],
    p: [p0, 0, 0, 0, 0, 0, 0, 0],
    pf,
    vf,
    af,
    direction: "up",
  };
}

export function snapshotProfile(draft: IProfileDraft): IGeneralJerkProfile {
  return {
    duration: draft.tSum[6],
    t: [draft.t[0], draft.t[1], draft.t[2], draft.t[3], draft.t[4], draft.t[5], draft.t[6]],
    tSum: [draft.tSum[0], draft.tSum[1], draft.tSum[2], draft.tSum[3], draft.tSum[4], draft.tSum[5], draft.tSum[6]],
    j: [draft.j[0], draft.j[1], draft.j[2], draft.j[3], draft.j[4], draft.j[5], draft.j[6]],
    a: [draft.a[0], draft.a[1], draft.a[2], draft.a[3], draft.a[4], draft.a[5], draft.a[6], draft.a[7]],
    v: [draft.v[0], draft.v[1], draft.v[2], draft.v[3], draft.v[4], draft.v[5], draft.v[6], draft.v[7]],
    p: [draft.p[0], draft.p[1], draft.p[2], draft.p[3], draft.p[4], draft.p[5], draft.p[6], draft.p[7]],
    pf: draft.pf,
    vf: draft.vf,
    af: draft.af,
    direction: draft.direction,
  };
}

/** Verify candidate 7-phase durations against boundary state and kinematic limits. */
export function checkProfile(
  draft: IProfileDraft,
  controlSigns: ControlSigns,
  limits: ReachedLimits,
  jf: number,
  vMax: number,
  vMin: number,
  aMax: number,
  aMin: number,
  setLimits = false,
): boolean {
  const { t, tSum, j, a, v, p } = draft;
  // Negated comparisons reject NaN produced by infeasible candidate sqrt/quotient formulas.
  if (!(t[0] >= 0)) return false;

  tSum[0] = t[0];
  for (let i = 0; i < 6; ++i) {
    if (!(t[i + 1]! >= 0)) return false;
    tSum[i + 1] = tSum[i]! + t[i + 1]!;
  }

  if (limits === "ACC0_ACC1_VEL" || limits === "ACC0_VEL" || limits === "ACC1_VEL" || limits === "VEL") {
    if (t[3] < Number.EPSILON) return false;
  }
  if (limits === "ACC0" || limits === "ACC0_ACC1") {
    if (t[1] < Number.EPSILON) return false;
  }
  if (limits === "ACC1" || limits === "ACC0_ACC1") {
    if (t[5] < Number.EPSILON) return false;
  }
  // Also rejects NaN or overflow in summed candidate durations.
  if (!(tSum[6] <= T_MAX)) return false;

  if (controlSigns === "UDDU") {
    j[0] = t[0] > 0 ? jf : 0;
    j[1] = 0;
    j[2] = t[2] > 0 ? -jf : 0;
    j[3] = 0;
    j[4] = t[4] > 0 ? -jf : 0;
    j[5] = 0;
    j[6] = t[6] > 0 ? jf : 0;
  } else {
    j[0] = t[0] > 0 ? jf : 0;
    j[1] = 0;
    j[2] = t[2] > 0 ? -jf : 0;
    j[3] = 0;
    j[4] = t[4] > 0 ? jf : 0;
    j[5] = 0;
    j[6] = t[6] > 0 ? -jf : 0;
  }

  draft.direction = vMax > 0 ? "up" : "down";
  const vUppLim = (draft.direction === "up" ? vMax : vMin) + V_EPS;
  const vLowLim = (draft.direction === "up" ? vMin : vMax) - V_EPS;

  for (let i = 0; i < 7; ++i) {
    const ti = t[i]!;
    const ji = j[i]!;
    const ai = a[i]!;
    const vi = v[i]!;
    const pi = p[i]!;
    a[i + 1] = ai + ti * ji;
    v[i + 1] = vi + ti * (ai + (ti * ji) / 2);
    p[i + 1] = pi + ti * (vi + ti * (ai / 2 + (ti * ji) / 6));

    if (
      i === 2 &&
      (limits === "ACC0_ACC1_VEL" ||
        limits === "ACC0_ACC1" ||
        limits === "ACC0_VEL" ||
        limits === "ACC1_VEL" ||
        limits === "VEL")
    ) {
      a[3] = 0;
    }

    if (setLimits) {
      if (limits === "ACC1" && i === 2) a[3] = aMin;
      if (limits === "ACC0_ACC1") {
        if (i === 0) a[1] = aMax;
        if (i === 4) a[5] = aMin;
      }
    }

    if (i > 1 && a[i + 1]! * ai < -Number.EPSILON) {
      const vAZero = vi - (ai * ai) / (2 * ji);
      if (vAZero > vUppLim || vAZero < vLowLim) return false;
    }
  }

  const aUppLim = (draft.direction === "up" ? aMax : aMin) + A_EPS;
  const aLowLim = (draft.direction === "up" ? aMin : aMax) - A_EPS;

  return (
    Math.abs(p[7] - draft.pf) < P_PRECISION &&
    Math.abs(v[7] - draft.vf) < V_PRECISION &&
    Math.abs(a[7] - draft.af) < A_PRECISION &&
    a[1] >= aLowLim &&
    a[3] >= aLowLim &&
    a[5] >= aLowLim &&
    a[1] <= aUppLim &&
    a[3] <= aUppLim &&
    a[5] <= aUppLim &&
    v[3] <= vUppLim &&
    v[4] <= vUppLim &&
    v[5] <= vUppLim &&
    v[6] <= vUppLim &&
    v[3] >= vLowLim &&
    v[4] >= vLowLim &&
    v[5] >= vLowLim &&
    v[6] >= vLowLim
  );
}

/** Verify candidate Step 2 profile against limits and optional reduced jerk bound. */
export function checkProfileWithTiming(
  draft: IProfileDraft,
  controlSigns: ControlSigns,
  limits: ReachedLimits,
  jf: number,
  vMax: number,
  vMin: number,
  aMax: number,
  aMin: number,
  jMax?: number,
): boolean {
  if (jMax !== undefined && !(Math.abs(jf) < Math.abs(jMax) + J_EPS)) return false;
  return checkProfile(draft, controlSigns, limits, jf, vMax, vMin, aMax, aMin, false);
}

/**
 * Sample a certified 7-phase general jerk profile at local second `time`.
 *
 * Adapted from pantor/ruckig@14c9814ff0 include/ruckig/profile.hpp:210-224 (MIT).
 * Clamps outside `[0, duration]` to the exact initial or final boundary state.
 */
export function readGeneralJerkMove(
  profile: IGeneralJerkProfile,
  time: number,
): IPathSample {
  if (time <= 0)
    return { position: profile.p[0], velocity: profile.v[0], acceleration: profile.a[0] };
  if (time >= profile.duration)
    return { position: profile.pf, velocity: profile.vf, acceleration: profile.af };

  let phase = 0;
  while (phase < 6 && time > profile.tSum[phase]!) ++phase;
  const start = phase === 0 ? 0 : profile.tSum[phase - 1]!;
  const dt = time - start;
  const p0 = profile.p[phase]!;
  const v0 = profile.v[phase]!;
  const a0 = profile.a[phase]!;
  const j0 = profile.j[phase]!;

  return {
    position: p0 + dt * (v0 + dt * (a0 / 2 + (dt * j0) / 6)),
    velocity: v0 + dt * (a0 + (dt * j0) / 2),
    acceleration: a0 + dt * j0,
  };
}
