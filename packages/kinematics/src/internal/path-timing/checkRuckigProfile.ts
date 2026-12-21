import type { IRuckigProfileDraft } from "./IRuckigProfileDraft";
import type { RuckigControlSigns } from "./RuckigControlSigns";
import type { RuckigReachedLimits } from "./RuckigReachedLimits";

const V_EPS = 1e-12;
const A_EPS = 1e-12;
const P_PRECISION = 1e-8;
const V_PRECISION = 1e-8;
const A_PRECISION = 1e-10;
const T_MAX = 1e12;

/**
 * Verify candidate 7-phase durations against boundary state and kinematic limits.
 *
 * Adapted from pantor/ruckig@14c9814ff0 include/ruckig/profile.hpp:171-255 (MIT).
 */
export function checkRuckigProfile(
  draft: IRuckigProfileDraft,
  controlSigns: RuckigControlSigns,
  limits: RuckigReachedLimits,
  jf: number,
  vMax: number,
  vMin: number,
  aMax: number,
  aMin: number,
  setLimits = false,
): boolean {
  const { t, tSum, j, a, v, p } = draft;
  if (t[0] < 0) return false;

  tSum[0] = t[0];
  for (let i = 0; i < 6; ++i) {
    if (t[i + 1]! < 0) return false;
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
  if (tSum[6] > T_MAX) return false;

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

    if (i > 1 && ji !== 0 && a[i + 1]! * ai < -Number.EPSILON) {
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
