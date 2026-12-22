import { checkRuckigProfile } from "./checkRuckigProfile";
import { createRuckigProfileDraft } from "./createRuckigProfileDraft";
import type { IGeneralJerkBlock } from "./IGeneralJerkBlock";
import type { IGeneralJerkBlockedInterval } from "./IGeneralJerkBlockedInterval";
import type { IGeneralJerkProfile } from "./IGeneralJerkProfile";
import type { IRuckigProfileDraft } from "./IRuckigProfileDraft";
import { snapshotRuckigProfile } from "./snapshotRuckigProfile";
import { solveRuckigQuarticMonic } from "./solveRuckigQuarticMonic";

/**
 * Ruckig third-order Position Step 1 minimum-duration & blocked-interval solver.
 *
 * Adapted from pantor/ruckig@14c9814ff0 src/ruckig/position_third_step1.cpp:7-566
 * and include/ruckig/block.hpp:15-156 (MIT).
 */

const EPSILON = Number.EPSILON;

function makeInterval(a: IGeneralJerkProfile, b: IGeneralJerkProfile): IGeneralJerkBlockedInterval {
  return a.duration < b.duration
    ? { left: a.duration, right: b.duration, profile: b }
    : { left: b.duration, right: a.duration, profile: a };
}

function calculateBlock(profiles: IGeneralJerkProfile[]): IGeneralJerkBlock | null {
  if (profiles.length === 0) return null;

  if (profiles.length === 1) {
    return { minimum: profiles[0]!.duration, profile: profiles[0]! };
  }

  if (profiles.length === 2) {
    if (Math.abs(profiles[0]!.duration - profiles[1]!.duration) < 8 * EPSILON) {
      return { minimum: profiles[0]!.duration, profile: profiles[0]! };
    }
    const idxMin = profiles[0]!.duration < profiles[1]!.duration ? 0 : 1;
    const idxOther = 1 - idxMin;
    return {
      minimum: profiles[idxMin]!.duration,
      profile: profiles[idxMin]!,
      blockedA: makeInterval(profiles[idxMin]!, profiles[idxOther]!),
    };
  }

  if (profiles.length === 4) {
    if (
      Math.abs(profiles[0]!.duration - profiles[1]!.duration) < 32 * EPSILON &&
      profiles[0]!.direction !== profiles[1]!.direction
    ) {
      profiles.splice(1, 1);
    } else if (
      Math.abs(profiles[2]!.duration - profiles[3]!.duration) < 256 * EPSILON &&
      profiles[2]!.direction !== profiles[3]!.direction
    ) {
      profiles.splice(3, 1);
    } else if (
      Math.abs(profiles[0]!.duration - profiles[3]!.duration) < 256 * EPSILON &&
      profiles[0]!.direction !== profiles[3]!.direction
    ) {
      profiles.splice(3, 1);
    } else {
      return null;
    }
  } else if (profiles.length % 2 === 0) {
    return null;
  }

  let idxMin = 0;
  for (let i = 1; i < profiles.length; ++i) {
    if (profiles[i]!.duration < profiles[idxMin]!.duration) idxMin = i;
  }

  const pMin = profiles[idxMin]!;

  if (profiles.length === 3) {
    const p1 = profiles[(idxMin + 1) % 3]!;
    const p2 = profiles[(idxMin + 2) % 3]!;
    return {
      minimum: pMin.duration,
      profile: pMin,
      blockedA: makeInterval(p1, p2),
    };
  }

  if (profiles.length === 5) {
    const p1 = profiles[(idxMin + 1) % 5]!;
    const p2 = profiles[(idxMin + 2) % 5]!;
    const p3 = profiles[(idxMin + 3) % 5]!;
    const p4 = profiles[(idxMin + 4) % 5]!;
    return p1.direction === p2.direction
      ? { minimum: pMin.duration, profile: pMin, blockedA: makeInterval(p1, p2), blockedB: makeInterval(p3, p4) }
      : { minimum: pMin.duration, profile: pMin, blockedA: makeInterval(p1, p4), blockedB: makeInterval(p2, p3) };
  }

  return null;
}

export function solveRuckigStep1(
  p0: number,
  v0: number,
  a0: number,
  pf: number,
  vf: number,
  af: number,
  _vMax: number,
  _vMin: number,
  _aMax: number,
  _aMin: number,
  _jMax: number,
): IGeneralJerkBlock | null {
  const pd = pf - p0;
  const v0_v0 = v0 * v0;
  const vf_vf = vf * vf;
  const a0_a0 = a0 * a0;
  const af_af = af * af;
  const a0_p3 = a0 * a0_a0;
  const a0_p4 = a0_a0 * a0_a0;
  const af_p3 = af * af_af;
  const af_p4 = af_af * af_af;
  const jMax_jMax = _jMax * _jMax;

  const draft: IRuckigProfileDraft = createRuckigProfileDraft(p0, v0, a0, pf, vf, af);
  const valid: IGeneralJerkProfile[] = [];
  const add = (): void => {
    valid.push(snapshotRuckigProfile(draft));
  };

  function timeAllVel(vMax: number, vMin: number, aMax: number, aMin: number, jMax: number): void {
    const t = draft.t;
    t[0] = (-a0 + aMax) / jMax;
    t[1] = (a0_a0 / 2 - aMax * aMax - jMax * (v0 - vMax)) / (aMax * jMax);
    t[2] = aMax / jMax;
    t[3] =
      (3 * (a0_p4 * aMin - af_p4 * aMax) +
        8 * aMax * aMin * (af_p3 - a0_p3 + 3 * jMax * (a0 * v0 - af * vf)) +
        6 * a0_a0 * aMin * (aMax * aMax - 2 * jMax * v0) -
        6 * af_af * aMax * (aMin * aMin - 2 * jMax * vf) -
        12 *
          jMax *
          (aMax * aMin * (aMax * (v0 + vMax) - aMin * (vf + vMax) - 2 * jMax * pd) +
            (aMin - aMax) * jMax * vMax * vMax +
            jMax * (aMax * vf_vf - aMin * v0_v0))) /
      (24 * aMax * aMin * jMax_jMax * vMax);
    t[4] = -aMin / jMax;
    t[5] = -(af_af / 2 - aMin * aMin - jMax * (vf - vMax)) / (aMin * jMax);
    t[6] = t[4] + af / jMax;

    if (checkRuckigProfile(draft, "UDDU", "ACC0_ACC1_VEL", jMax, vMax, vMin, aMax, aMin)) {
      add();
      return;
    }

    const radAcc0 = a0_a0 / (2 * jMax_jMax) + (vMax - v0) / jMax;
    const t_acc0 = radAcc0 >= 0 ? Math.sqrt(radAcc0) : -1;
    if (radAcc0 >= 0) {
      t[0] = t_acc0 - a0 / jMax;
      t[1] = 0;
      t[2] = t_acc0;
      t[3] =
        -(
          3 * af_p4 -
          8 * aMin * (af_p3 - a0_p3) -
          24 * aMin * jMax * (a0 * v0 - af * vf) +
          6 * af_af * (aMin * aMin - 2 * jMax * vf) -
          12 *
            jMax *
            (2 * aMin * jMax * pd +
              aMin * aMin * (vf + vMax) +
              jMax * (vMax * vMax - vf_vf) +
              aMin * t_acc0 * (a0_a0 - 2 * jMax * (v0 + vMax)))
        ) /
        (24 * aMin * jMax_jMax * vMax);

      if (checkRuckigProfile(draft, "UDDU", "ACC1_VEL", jMax, vMax, vMin, aMax, aMin)) {
        add();
        return;
      }
    }

    const radAcc1 = af_af / (2 * jMax_jMax) + (vMax - vf) / jMax;
    if (radAcc1 < 0) return;
    const t_acc1 = Math.sqrt(radAcc1);
    t[0] = (-a0 + aMax) / jMax;
    t[1] = (a0_a0 / 2 - aMax * aMax - jMax * (v0 - vMax)) / (aMax * jMax);
    t[2] = aMax / jMax;
    t[3] =
      (3 * a0_p4 +
        8 * aMax * (af_p3 - a0_p3) +
        24 * aMax * jMax * (a0 * v0 - af * vf) +
        6 * a0_a0 * (aMax * aMax - 2 * jMax * v0) -
        12 *
          jMax *
          (-2 * aMax * jMax * pd +
            aMax * aMax * (v0 + vMax) +
            jMax * (vMax * vMax - v0_v0) +
            aMax * t_acc1 * (-af_af + 2 * (vf + vMax) * jMax))) /
      (24 * aMax * jMax_jMax * vMax);
    t[4] = t_acc1;
    t[5] = 0;
    t[6] = t_acc1 + af / jMax;

    if (checkRuckigProfile(draft, "UDDU", "ACC0_VEL", jMax, vMax, vMin, aMax, aMin)) {
      add();
      return;
    }

    if (radAcc0 < 0) return;
    t[0] = t_acc0 - a0 / jMax;
    t[1] = 0;
    t[2] = t_acc0;
    t[3] =
      (af_p3 - a0_p3) / (3 * jMax_jMax * vMax) +
      (a0 * v0 - af * vf + (af_af * t_acc1 + a0_a0 * t_acc0) / 2) / (jMax * vMax) -
      (v0 / vMax + 1) * t_acc0 -
      (vf / vMax + 1) * t_acc1 +
      pd / vMax;

    if (checkRuckigProfile(draft, "UDDU", "VEL", jMax, vMax, vMin, aMax, aMin)) add();
  }

  function timeAcc0Acc1(
    vMax: number,
    vMin: number,
    aMax: number,
    aMin: number,
    jMax: number,
    returnAfterFound: boolean,
  ): void {
    let h1 =
      (3 * (af_p4 * aMax - a0_p4 * aMin) +
        aMax * aMin * (8 * (a0_p3 - af_p3) + 3 * aMax * aMin * (aMax - aMin) + 6 * aMin * af_af - 6 * aMax * a0_a0) +
        12 *
          jMax *
          (aMax * aMin * ((aMax - 2 * a0) * v0 - (aMin - 2 * af) * vf) + aMin * a0_a0 * v0 - aMax * af_af * vf)) /
        (3 * (aMax - aMin) * jMax_jMax) +
      (4 * (aMax * vf_vf - aMin * v0_v0 - 2 * aMin * aMax * pd)) / (aMax - aMin);

    if (h1 >= 0) {
      h1 = Math.sqrt(h1) / 2;
      const h2 = a0_a0 / (2 * aMax * jMax) + (aMin - 2 * aMax) / (2 * jMax) - v0 / aMax;
      const h3 = -af_af / (2 * aMin * jMax) - (aMax - 2 * aMin) / (2 * jMax) + vf / aMin;
      const t = draft.t;

      if (h2 > h1 / aMax && h3 > -h1 / aMin) {
        t[0] = (-a0 + aMax) / jMax;
        t[1] = h2 - h1 / aMax;
        t[2] = aMax / jMax;
        t[3] = 0;
        t[4] = -aMin / jMax;
        t[5] = h3 + h1 / aMin;
        t[6] = t[4] + af / jMax;
        if (checkRuckigProfile(draft, "UDDU", "ACC0_ACC1", jMax, vMax, vMin, aMax, aMin, true)) {
          add();
          if (returnAfterFound) return;
        }
      }

      if (h2 > -h1 / aMax && h3 > h1 / aMin) {
        t[0] = (-a0 + aMax) / jMax;
        t[1] = h2 + h1 / aMax;
        t[2] = aMax / jMax;
        t[3] = 0;
        t[4] = -aMin / jMax;
        t[5] = h3 - h1 / aMin;
        t[6] = t[4] + af / jMax;
        if (checkRuckigProfile(draft, "UDDU", "ACC0_ACC1", jMax, vMax, vMin, aMax, aMin, true)) add();
      }
    }
  }

  function timeAllNoneAcc0Acc1(
    vMax: number,
    vMin: number,
    aMax: number,
    aMin: number,
    jMax: number,
    returnAfterFound: boolean,
  ): void {
    const h2_none = (a0_a0 - af_af) / (2 * jMax) + (vf - v0);
    const h2_h2 = h2_none * h2_none;
    const t_min_none = (a0 - af) / jMax;
    const t_max_none = (aMax - aMin) / jMax;

    const pNone0 = 0;
    const pNone1 = (-2 * (a0_a0 + af_af - 2 * jMax * (v0 + vf))) / jMax_jMax;
    const pNone2 = (4 * (a0_p3 - af_p3 + 3 * jMax * (af * vf - a0 * v0))) / (3 * jMax * jMax_jMax) - (4 * pd) / jMax;
    const pNone3 = -h2_h2 / jMax_jMax;

    const h3_acc0 = (a0_a0 - af_af) / (2 * aMax * jMax) + (vf - v0) / aMax;
    const t_min_acc0 = (aMax - af) / jMax;
    const t_max_acc0 = (aMax - aMin) / jMax;
    const h0_acc0 =
      3 * (af_p4 - a0_p4) +
      8 * (a0_p3 - af_p3) * aMax +
      24 * aMax * jMax * (af * vf - a0 * v0) -
      6 * a0_a0 * (aMax * aMax - 2 * jMax * v0) +
      6 * af_af * (aMax * aMax - 2 * jMax * vf) +
      12 * jMax * (jMax * (vf_vf - v0_v0 - 2 * aMax * pd) - aMax * aMax * (vf - v0));
    const h2_acc0 = -af_af + aMax * aMax + 2 * jMax * vf;

    const pAcc00 = (-2 * aMax) / jMax;
    const pAcc01 = h2_acc0 / jMax_jMax;
    const pAcc02 = 0;
    const pAcc03 = h0_acc0 / (12 * jMax_jMax * jMax_jMax);

    const h3_acc1 = -(a0_a0 + af_af) / (2 * jMax * aMin) + aMin / jMax + (vf - v0) / aMin;
    const t_min_acc1 = (aMin - a0) / jMax;
    const t_max_acc1 = (aMax - a0) / jMax;
    const h0_acc1 =
      (a0_p4 - af_p4) / 4 +
      (2 * (af_p3 - a0_p3) * aMin) / 3 +
      ((a0_a0 - af_af) * aMin * aMin) / 2 +
      jMax *
        (af_af * vf +
          a0_a0 * v0 +
          2 * aMin * (jMax * pd - a0 * v0 - af * vf) +
          aMin * aMin * (v0 + vf) +
          jMax * (v0_v0 - vf_vf));
    const h2_acc1 = a0_a0 - a0 * aMin + 2 * jMax * v0;

    const pAcc10 = (2 * (2 * a0 - aMin)) / jMax;
    const pAcc11 = (5 * a0_a0 + aMin * (aMin - 6 * a0) + 2 * jMax * v0) / jMax_jMax;
    const pAcc12 = (2 * (a0 - aMin) * h2_acc1) / (jMax_jMax * jMax);
    const pAcc13 = h0_acc1 / (jMax_jMax * jMax_jMax);

    const rootsNone = solveRuckigQuarticMonic(pNone0, pNone1, pNone2, pNone3);
    const rootsAcc0 = solveRuckigQuarticMonic(pAcc00, pAcc01, pAcc02, pAcc03);
    const rootsAcc1 = solveRuckigQuarticMonic(pAcc10, pAcc11, pAcc12, pAcc13);
    const pt = draft.t;

    for (let t of rootsNone) {
      if (t < t_min_none || t > t_max_none) continue;
      if (t > EPSILON) {
        const h1 = jMax * t * t;
        const orig =
          -h2_h2 / (4 * jMax * t) +
          h2_none * (af / jMax + t) +
          (4 * a0_p3 +
            2 * af_p3 -
            6 * a0_a0 * (af + 2 * jMax * t) +
            12 * (af - a0) * jMax * v0 +
            3 * jMax_jMax * (-4 * pd + (h1 + 8 * v0) * t)) /
            (12 * jMax_jMax);
        const deriv = h2_none + 2 * v0 - a0_a0 / jMax + h2_h2 / (4 * h1) + (3 * h1) / 4;
        if (Math.abs(deriv) > EPSILON) t -= orig / deriv;
      }
      if (Math.abs(t) <= EPSILON) continue;
      const h0 = h2_none / (2 * jMax * t);
      pt[0] = h0 + t / 2 - a0 / jMax;
      pt[1] = 0;
      pt[2] = t;
      pt[3] = 0;
      pt[4] = 0;
      pt[5] = 0;
      pt[6] = -h0 + t / 2 + af / jMax;
      if (checkRuckigProfile(draft, "UDDU", "NONE", jMax, vMax, vMin, aMax, aMin)) {
        add();
        if (returnAfterFound) return;
      }
    }

    for (let t of rootsAcc0) {
      if (t < t_min_acc0 || t > t_max_acc0) continue;
      if (t > EPSILON) {
        const h1 = jMax * t;
        const orig = h0_acc0 / (12 * jMax_jMax * t) + t * (h2_acc0 + h1 * (h1 - 2 * aMax));
        const deriv = 2 * (h2_acc0 + h1 * (2 * h1 - 3 * aMax));
        if (Math.abs(deriv) > EPSILON) t -= orig / deriv;
      }
      pt[0] = (-a0 + aMax) / jMax;
      pt[1] = h3_acc0 - 2 * t + (jMax / aMax) * t * t;
      pt[2] = t;
      pt[3] = 0;
      pt[4] = 0;
      pt[5] = 0;
      pt[6] = (af - aMax) / jMax + t;
      if (checkRuckigProfile(draft, "UDDU", "ACC0", jMax, vMax, vMin, aMax, aMin)) {
        add();
        if (returnAfterFound) return;
      }
    }

    for (let t of rootsAcc1) {
      if (t < t_min_acc1 || t > t_max_acc1) continue;
      if (t > EPSILON) {
        const h5 = a0_p3 + 2 * jMax * a0 * v0;
        let h1 = jMax * t;
        let orig =
          -(
            h0_acc1 / 2 +
            h1 *
              (h5 +
                a0 * (aMin - 2 * h1) * (aMin - h1) +
                a0_a0 * ((5 * h1) / 2 - 2 * aMin) +
                (aMin * aMin * h1) / 2 +
                jMax * (h1 / 2 - aMin) * (h1 * t + 2 * v0))
          ) / jMax;
        let deriv = (aMin - a0 - h1) * (h2_acc1 + h1 * (4 * a0 - aMin + 2 * h1));
        if (Math.abs(deriv) > EPSILON) t -= Math.min(orig / deriv, t);

        h1 = jMax * t;
        orig =
          -(
            h0_acc1 / 2 +
            h1 *
              (h5 +
                a0 * (aMin - 2 * h1) * (aMin - h1) +
                a0_a0 * ((5 * h1) / 2 - 2 * aMin) +
                (aMin * aMin * h1) / 2 +
                jMax * (h1 / 2 - aMin) * (h1 * t + 2 * v0))
          ) / jMax;
        if (Math.abs(orig) > 1e-9) {
          deriv = (aMin - a0 - h1) * (h2_acc1 + h1 * (4 * a0 - aMin + 2 * h1));
          if (Math.abs(deriv) > EPSILON) t -= orig / deriv;
          h1 = jMax * t;
          orig =
            -(
              h0_acc1 / 2 +
              h1 *
                (h5 +
                  a0 * (aMin - 2 * h1) * (aMin - h1) +
                  a0_a0 * ((5 * h1) / 2 - 2 * aMin) +
                  (aMin * aMin * h1) / 2 +
                  jMax * (h1 / 2 - aMin) * (h1 * t + 2 * v0))
            ) / jMax;
          if (Math.abs(orig) > 1e-9) {
            deriv = (aMin - a0 - h1) * (h2_acc1 + h1 * (4 * a0 - aMin + 2 * h1));
            if (Math.abs(deriv) > EPSILON) t -= orig / deriv;
          }
        }
      }
      pt[0] = t;
      pt[1] = 0;
      pt[2] = (a0 - aMin) / jMax + t;
      pt[3] = 0;
      pt[4] = 0;
      pt[5] = h3_acc1 - ((2 * a0 + jMax * t) * t) / aMin;
      pt[6] = (af - aMin) / jMax;
      if (checkRuckigProfile(draft, "UDDU", "ACC1", jMax, vMax, vMin, aMax, aMin, true)) {
        add();
        if (returnAfterFound) return;
      }
    }
  }

  function timeAcc1VelTwoStep(vMax: number, vMin: number, aMax: number, aMin: number, jMax: number): void {
    const t = draft.t;
    t[0] = 0;
    t[1] = 0;
    t[2] = a0 / jMax;
    t[3] =
      -(
        3 * af_p4 -
        8 * aMin * (af_p3 - a0_p3) -
        24 * aMin * jMax * (a0 * v0 - af * vf) +
        6 * af_af * (aMin * aMin - 2 * jMax * vf) -
        12 *
          jMax *
          (2 * aMin * jMax * pd +
            aMin * aMin * (vf + vMax) +
            jMax * (vMax * vMax - vf_vf) +
            (aMin * a0 * (a0_a0 - 2 * jMax * (v0 + vMax))) / jMax)
      ) /
      (24 * aMin * jMax_jMax * vMax);
    t[4] = -aMin / jMax;
    t[5] = -(af_af / 2 - aMin * aMin + jMax * (vMax - vf)) / (aMin * jMax);
    t[6] = t[4] + af / jMax;
    if (checkRuckigProfile(draft, "UDDU", "ACC1_VEL", jMax, vMax, vMin, aMax, aMin)) add();
  }

  function timeAcc0TwoStep(vMax: number, vMin: number, aMax: number, aMin: number, jMax: number): void {
    const t = draft.t;
    if (Math.abs(a0) > EPSILON) {
      t[0] = 0;
      t[1] = (af_af - a0_a0 + 2 * jMax * (vf - v0)) / (2 * a0 * jMax);
      t[2] = (a0 - af) / jMax;
      t[3] = 0;
      t[4] = 0;
      t[5] = 0;
      t[6] = 0;
      if (checkRuckigProfile(draft, "UDDU", "ACC0", jMax, vMax, vMin, aMax, aMin)) {
        add();
        return;
      }
    }

    t[0] = (-a0 + aMax) / jMax;
    t[1] = (a0_a0 + af_af - 2 * aMax * aMax + 2 * jMax * (vf - v0)) / (2 * aMax * jMax);
    t[2] = (-af + aMax) / jMax;
    t[3] = 0;
    t[4] = 0;
    t[5] = 0;
    t[6] = 0;
    if (checkRuckigProfile(draft, "UDDU", "ACC0", jMax, vMax, vMin, aMax, aMin)) {
      add();
      return;
    }

    {
      const h0 = 3 * (af_af - a0_a0 + 2 * jMax * (v0 + vf));
      const h2 = a0_p3 + 2 * af_p3 + 6 * jMax_jMax * pd + 6 * (af - a0) * jMax * vf - 3 * a0 * af_af;
      const rad =
        2 *
        (2 * h2 * h2 +
          h0 *
            (a0_p4 -
              6 * a0_a0 * (af_af + 2 * jMax * vf) +
              8 * a0 * (af_p3 + 3 * jMax_jMax * pd + 3 * af * jMax * vf) -
              3 * (af_p4 + 4 * af_af * jMax * vf + 4 * jMax_jMax * (vf_vf - v0_v0))));
      if (rad >= 0 && Math.abs(h0) > EPSILON) {
        const h1 = (Math.sqrt(rad) * Math.abs(jMax)) / jMax;
        t[0] = (4 * af_p3 + 2 * a0_p3 - 6 * a0 * af_af + 12 * jMax_jMax * pd + 12 * (af - a0) * jMax * vf + h1) / (2 * jMax * h0);
        t[1] = -h1 / (jMax * h0);
        t[2] = (-4 * a0_p3 - 2 * af_p3 + 6 * a0_a0 * af + 12 * jMax_jMax * pd - 12 * (af - a0) * jMax * v0 + h1) / (2 * jMax * h0);
        t[3] = 0;
        t[4] = 0;
        t[5] = 0;
        t[6] = 0;
        if (checkRuckigProfile(draft, "UDDU", "ACC0", jMax, vMax, vMin, aMax, aMin)) {
          add();
          return;
        }
      }
    }

    {
      const span = (aMax - aMin) / jMax;
      t[0] = (-a0 + aMax) / jMax;
      t[1] = (a0_a0 - af_af) / (2 * aMax * jMax) + (vf - v0 + jMax * span * span) / aMax - 2 * span;
      t[2] = span;
      t[3] = 0;
      t[4] = 0;
      t[5] = 0;
      t[6] = (af - aMin) / jMax;
      if (checkRuckigProfile(draft, "UDDU", "ACC0", jMax, vMax, vMin, aMax, aMin)) add();
    }
  }

  function timeVelTwoStep(vMax: number, vMin: number, aMax: number, aMin: number, jMax: number): void {
    const rad = af_af / (2 * jMax_jMax) + (vMax - vf) / jMax;
    if (rad < 0) return;
    const h1 = Math.sqrt(rad);
    const t = draft.t;

    t[0] = -a0 / jMax;
    t[1] = 0;
    t[2] = 0;
    t[3] =
      (af_p3 - a0_p3) / (3 * jMax_jMax * vMax) +
      (a0 * v0 - af * vf + (af_af * h1) / 2) / (jMax * vMax) -
      (vf / vMax + 1) * h1 +
      pd / vMax;
    t[4] = h1;
    t[5] = 0;
    t[6] = h1 + af / jMax;
    if (checkRuckigProfile(draft, "UDDU", "VEL", jMax, vMax, vMin, aMax, aMin)) {
      add();
      return;
    }

    t[0] = 0;
    t[1] = 0;
    t[2] = a0 / jMax;
    t[3] =
      (af_p3 - a0_p3) / (3 * jMax_jMax * vMax) +
      (a0 * v0 - af * vf + (af_af * h1 + a0_p3 / jMax) / 2) / (jMax * vMax) -
      ((v0 / vMax + 1) * a0) / jMax -
      (vf / vMax + 1) * h1 +
      pd / vMax;
    t[4] = h1;
    t[5] = 0;
    t[6] = h1 + af / jMax;
    if (checkRuckigProfile(draft, "UDDU", "VEL", jMax, vMax, vMin, aMax, aMin)) add();
  }

  function timeNoneTwoStep(vMax: number, vMin: number, aMax: number, aMin: number, jMax: number): void {
    const t = draft.t;
    const rad = (a0_a0 + af_af) / 2 + jMax * (vf - v0);
    if (rad >= 0) {
      const h0 = (Math.sqrt(rad) * Math.abs(jMax)) / jMax;
      t[0] = (h0 - a0) / jMax;
      t[1] = 0;
      t[2] = (h0 - af) / jMax;
      t[3] = 0;
      t[4] = 0;
      t[5] = 0;
      t[6] = 0;
      if (checkRuckigProfile(draft, "UDDU", "NONE", jMax, vMax, vMin, aMax, aMin)) {
        add();
        return;
      }
    }

    t[0] = (af - a0) / jMax;
    t[1] = 0;
    t[2] = 0;
    t[3] = 0;
    t[4] = 0;
    t[5] = 0;
    t[6] = 0;
    if (checkRuckigProfile(draft, "UDDU", "NONE", jMax, vMax, vMin, aMax, aMin)) add();
  }

  if (Math.abs(vf) < EPSILON && Math.abs(af) < EPSILON) {
    const vMax = pd >= 0 ? _vMax : _vMin;
    const vMin = pd >= 0 ? _vMin : _vMax;
    const aMax = pd >= 0 ? _aMax : _aMin;
    const aMin = pd >= 0 ? _aMin : _aMax;
    const jMax = pd >= 0 ? _jMax : -_jMax;

    if (Math.abs(v0) < EPSILON && Math.abs(a0) < EPSILON && Math.abs(pd) < EPSILON) {
      timeAllNoneAcc0Acc1(vMax, vMin, aMax, aMin, jMax, true);
    } else {
      timeAllVel(vMax, vMin, aMax, aMin, jMax);
      if (valid.length === 0) timeAllNoneAcc0Acc1(vMax, vMin, aMax, aMin, jMax, true);
      if (valid.length === 0) timeAcc0Acc1(vMax, vMin, aMax, aMin, jMax, true);
      if (valid.length === 0) timeAllVel(vMin, vMax, aMin, aMax, -jMax);
      if (valid.length === 0) timeAllNoneAcc0Acc1(vMin, vMax, aMin, aMax, -jMax, true);
      if (valid.length === 0) timeAcc0Acc1(vMin, vMax, aMin, aMax, -jMax, true);
    }
  } else {
    timeAllNoneAcc0Acc1(_vMax, _vMin, _aMax, _aMin, _jMax, false);
    timeAllNoneAcc0Acc1(_vMin, _vMax, _aMin, _aMax, -_jMax, false);
    timeAcc0Acc1(_vMax, _vMin, _aMax, _aMin, _jMax, false);
    timeAcc0Acc1(_vMin, _vMax, _aMin, _aMax, -_jMax, false);
    timeAllVel(_vMax, _vMin, _aMax, _aMin, _jMax);
    timeAllVel(_vMin, _vMax, _aMin, _aMax, -_jMax);
  }

  if (valid.length === 0) {
    const fallbacks: readonly (() => void)[] = [
      () => timeNoneTwoStep(_vMax, _vMin, _aMax, _aMin, _jMax),
      () => timeNoneTwoStep(_vMin, _vMax, _aMin, _aMax, -_jMax),
      () => timeAcc0TwoStep(_vMax, _vMin, _aMax, _aMin, _jMax),
      () => timeAcc0TwoStep(_vMin, _vMax, _aMin, _aMax, -_jMax),
      () => timeVelTwoStep(_vMax, _vMin, _aMax, _aMin, _jMax),
      () => timeVelTwoStep(_vMin, _vMax, _aMin, _aMax, -_jMax),
      () => timeAcc1VelTwoStep(_vMax, _vMin, _aMax, _aMin, _jMax),
      () => timeAcc1VelTwoStep(_vMin, _vMax, _aMin, _aMax, -_jMax),
    ];
    for (const run of fallbacks) {
      run();
      if (valid.length > 0) break;
    }
  }

  return calculateBlock(valid);
}
