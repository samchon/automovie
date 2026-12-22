import { checkRuckigProfileWithTiming } from "./checkRuckigProfileWithTiming";
import { createRuckigProfileDraft } from "./createRuckigProfileDraft";
import { differentiateRuckigMonicPolynomial } from "./differentiateRuckigMonicPolynomial";
import { differentiateRuckigPolynomial } from "./differentiateRuckigPolynomial";
import { evaluateRuckigPolynomial } from "./evaluateRuckigPolynomial";
import type { IGeneralJerkProfile } from "./IGeneralJerkProfile";
import type { IRuckigProfileDraft } from "./IRuckigProfileDraft";
import { RUCKIG_ROOT_TOLERANCE } from "./RUCKIG_ROOT_TOLERANCE";
import { shrinkRuckigInterval } from "./shrinkRuckigInterval";
import { snapshotRuckigProfile } from "./snapshotRuckigProfile";
import { solveRuckigCubic } from "./solveRuckigCubic";
import { solveRuckigQuarticMonic } from "./solveRuckigQuarticMonic";

/**
 * Ruckig third-order Position Step 2 synchronized-duration solver.
 *
 * Adapted from pantor/ruckig@14c9814ff0 src/ruckig/position_third_step2.cpp:7-1138 (MIT).
 */

const EPSILON = Number.EPSILON;

export function solveRuckigStep2(
  tf: number,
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
): IGeneralJerkProfile | null {
  const pd = pf - p0;
  const tf_tf = tf * tf;
  const tf_p3 = tf_tf * tf;
  const tf_p4 = tf_tf * tf_tf;

  const vd = vf - v0;
  const vd_vd = vd * vd;
  const ad = af - a0;
  const ad_ad = ad * ad;

  const a0_a0 = a0 * a0;
  const af_af = af * af;
  const a0_p3 = a0 * a0_a0;
  const a0_p4 = a0_a0 * a0_a0;
  const a0_p5 = a0_p3 * a0_a0;
  const a0_p6 = a0_p4 * a0_a0;
  const af_p3 = af * af_af;
  const af_p4 = af_af * af_af;
  const af_p5 = af_p3 * af_af;
  const af_p6 = af_p4 * af_af;

  const jMax_jMax = _jMax * _jMax;
  const g1 = -pd + tf * v0;
  const g2 = -2 * pd + tf * (v0 + vf);

  const draft: IRuckigProfileDraft = createRuckigProfileDraft(p0, v0, a0, pf, vf, af);
  const pt = draft.t;

  function timeAcc0Acc1Vel(vMax: number, vMin: number, aMax: number, aMin: number, jMax: number): boolean {
    if ((2 * (aMax - aMin) + ad) / jMax < tf) {
      const rad =
        (a0_p4 +
          af_p4 -
          (4 * a0_p3 * (2 * aMax + aMin)) / 3 -
          (4 * af_p3 * (aMax + 2 * aMin)) / 3 +
          2 * (a0_a0 - af_af) * aMax * aMax +
          (4 * a0 * aMax - 2 * a0_a0) * (af_af - 2 * af * aMin + (aMin - aMax) * aMin + 2 * jMax * (aMin * tf - vd)) +
          2 * af_af * (aMin * aMin + 2 * jMax * (aMax * tf - vd)) +
          4 * jMax * (2 * aMin * (af * vd + jMax * g1) + (aMax * aMax - aMin * aMin) * vd + jMax * vd_vd) +
          8 * aMax * jMax_jMax * (pd - tf * vf)) /
          (aMax * aMin) +
        4 * af_af +
        2 * a0_a0 +
        (4 * af + aMax - aMin) * (aMax - aMin) +
        4 * jMax * (aMin - aMax + jMax * tf - 2 * af) * tf;
      if (rad >= 0) {
        const h1 = (Math.sqrt(rad) * Math.abs(jMax)) / jMax;
        pt[0] = (-a0 + aMax) / jMax;
        pt[1] =
          (-(af_af - a0_a0 + 2 * aMax * aMax + aMin * (aMin - 2 * ad - 3 * aMax) + 2 * jMax * (aMin * tf - vd)) + aMin * h1) /
          (2 * (aMax - aMin) * jMax);
        pt[2] = aMax / jMax;
        pt[3] = (aMin - aMax + h1) / (2 * jMax);
        pt[4] = -aMin / jMax;
        pt[5] = tf - (pt[0] + pt[1] + pt[2] + pt[3] + 2 * pt[4] + af / jMax);
        pt[6] = pt[4] + af / jMax;
        if (checkRuckigProfileWithTiming(draft, "UDDU", "ACC0_ACC1_VEL", jMax, vMax, vMin, aMax, aMin)) return true;
      }
    }

    if ((-a0 + 4 * aMax - af) / jMax < tf) {
      const denom = a0_a0 + af_af - 2 * (a0 + af) * aMax + 2 * (aMax * aMax - aMax * jMax * tf + jMax * vd);
      if (Math.abs(denom) > EPSILON) {
        pt[0] = (-a0 + aMax) / jMax;
        pt[1] =
          (3 * (a0_p4 + af_p4) -
            4 * (a0_p3 + af_p3) * aMax -
            4 * af_p3 * aMax +
            24 * (a0 + af) * aMax * aMax * aMax -
            6 * (af_af + a0_a0) * (aMax * aMax - 2 * jMax * vd) +
            6 * a0_a0 * (af_af - 2 * af * aMax - 2 * aMax * jMax * tf) -
            12 * aMax * aMax * (2 * aMax * aMax - 2 * aMax * jMax * tf + jMax * vd) -
            24 * af * aMax * jMax * vd +
            12 * jMax_jMax * (2 * aMax * g1 + vd_vd)) /
          (12 * aMax * jMax * denom);
        pt[2] = aMax / jMax;
        pt[3] = (-a0_a0 - af_af + 2 * aMax * (a0 + af - 2 * aMax) - 2 * jMax * vd) / (2 * aMax * jMax) + tf;
        pt[4] = pt[2];
        pt[5] = tf - (pt[0] + pt[1] + pt[2] + pt[3] + 2 * pt[4] - af / jMax);
        pt[6] = pt[4] - af / jMax;
        if (checkRuckigProfileWithTiming(draft, "UDUD", "ACC0_ACC1_VEL", jMax, vMax, vMin, aMax, aMin)) return true;
      }
    }

    return false;
  }

  function timeAcc1Vel(vMax: number, vMin: number, aMax: number, aMin: number, jMax: number): boolean {
    {
      const ph1 = a0_a0 + af_af - aMin * (a0 + 2 * af - aMin) - 2 * jMax * (vd - aMin * tf);
      const ph2 = 2 * aMin * (jMax * g1 + af * vd) - aMin * aMin * vd + jMax * vd_vd;
      const ph3 = af_af + aMin * (aMin - 2 * af) - 2 * jMax * (vd - aMin * tf);
      const roots = solveRuckigQuarticMonic(
        (2 * (2 * a0 - aMin)) / jMax,
        (4 * a0_a0 + ph1 - 3 * a0 * aMin) / jMax_jMax,
        (2 * a0 * ph1) / (jMax_jMax * jMax),
        (3 * (a0_p4 + af_p4) - 4 * (a0_p3 + 2 * af_p3) * aMin + 6 * af_af * (aMin * aMin - 2 * jMax * vd) + 12 * jMax * ph2 + 6 * a0_a0 * ph3) /
          (12 * jMax_jMax * jMax_jMax),
      );
      const tMin = -a0 / jMax;
      const tMax = Math.min((tf + (2 * aMin) / jMax - (a0 + af) / jMax) / 2, (aMax - a0) / jMax);
      for (let t of roots) {
        if (t < tMin || t > tMax) continue;
        if (Math.abs(a0 + jMax * t) > 16 * EPSILON) {
          const h0 = jMax * t * t;
          const orig =
            -pd +
            (3 * (a0_p4 + af_p4) -
              8 * af_p3 * aMin -
              4 * a0_p3 * aMin +
              6 * af_af * (aMin * aMin + 2 * jMax * (h0 - vd)) +
              6 * a0_a0 * (af_af - 2 * af * aMin + aMin * aMin + 2 * aMin * jMax * (-2 * t + tf) + 2 * jMax * (5 * h0 - vd)) +
              24 * a0 * jMax * t * (a0_a0 + af_af - 2 * af * aMin + aMin * aMin + 2 * jMax * (aMin * (-t + tf) + h0 - vd)) -
              24 * af * aMin * jMax * (h0 - vd) +
              12 * jMax * (aMin * aMin * (h0 - vd) + jMax * (h0 - vd) * (h0 - vd))) /
              (24 * aMin * jMax_jMax) +
            h0 * (tf - t) +
            tf * v0;
          const deriv =
            (a0 + jMax * t) *
            ((a0_a0 + af_af) / (aMin * jMax) + (aMin - a0 - 2 * af) / jMax + (4 * a0 * t + 2 * h0 - 2 * vd) / aMin + 2 * tf - 3 * t);
          if (Math.abs(deriv) > EPSILON) t -= orig / deriv;
        }
        const h1 = -((a0_a0 + af_af) / 2 + jMax * (-vd + 2 * a0 * t + jMax * t * t)) / aMin;
        pt[0] = t;
        pt[1] = 0;
        pt[2] = a0 / jMax + t;
        pt[3] = tf - (h1 - aMin + a0 + af) / jMax - 2 * t;
        pt[4] = -aMin / jMax;
        pt[5] = (h1 + aMin) / jMax;
        pt[6] = pt[4] + af / jMax;
        if (checkRuckigProfileWithTiming(draft, "UDDU", "ACC1_VEL", jMax, vMax, vMin, aMax, aMin)) return true;
      }
    }

    {
      const ph1 = a0_a0 - af_af + (2 * af - a0) * aMax - aMax * aMax - 2 * jMax * (vd - aMax * tf);
      const ph2 = aMax * aMax + 2 * jMax * vd;
      const ph3 = af_af + ph2 - 2 * aMax * (af + jMax * tf);
      const ph4 = 2 * aMax * jMax * g1 + aMax * aMax * vd + jMax * vd_vd;
      const roots = solveRuckigQuarticMonic(
        (4 * a0 - 2 * aMax) / jMax,
        (4 * a0_a0 - 3 * a0 * aMax + ph1) / jMax_jMax,
        (2 * a0 * ph1) / (jMax_jMax * jMax),
        (3 * (a0_p4 + af_p4) - 4 * (a0_p3 + 2 * af_p3) * aMax - 24 * af * aMax * jMax * vd + 12 * jMax * ph4 - 6 * a0_a0 * ph3 + 6 * af_af * ph2) /
          (12 * jMax_jMax * jMax_jMax),
      );
      const tMin = -a0 / jMax;
      const tMax = Math.min((tf + ad / jMax - (2 * aMax) / jMax) / 2, (aMax - a0) / jMax);
      for (const t of roots) {
        if (t > tMax || t < tMin) continue;
        const h1 = ((a0_a0 - af_af) / 2 + jMax_jMax * t * t - jMax * (vd - 2 * a0 * t)) / aMax;
        pt[0] = t;
        pt[1] = 0;
        pt[2] = t + a0 / jMax;
        pt[3] = tf + (h1 + ad - aMax) / jMax - 2 * t;
        pt[4] = aMax / jMax;
        pt[5] = -(h1 + aMax) / jMax;
        pt[6] = pt[4] - af / jMax;
        if (checkRuckigProfileWithTiming(draft, "UDUD", "ACC1_VEL", jMax, vMax, vMin, aMax, aMin)) return true;
      }
    }

    return false;
  }

  function timeAcc0Vel(vMax: number, vMin: number, aMax: number, aMin: number, jMax: number): boolean {
    if (tf < Math.max((-a0 + aMax) / jMax, 0) + Math.max(aMax / jMax, 0)) return false;
    const ph1 = 12 * jMax * (-aMax * aMax * vd - jMax * vd_vd + 2 * aMax * jMax * (-pd + tf * vf));

    {
      const roots = solveRuckigQuarticMonic(
        (2 * aMax) / jMax,
        (a0_a0 - af_af + 2 * ad * aMax + aMax * aMax + 2 * jMax * (vd - aMax * tf)) / jMax_jMax,
        0,
        -(
          -3 * (a0_p4 + af_p4) +
          4 * (af_p3 + 2 * a0_p3) * aMax -
          12 * a0 * aMax * (af_af - 2 * jMax * vd) +
          6 * a0_a0 * (af_af - aMax * aMax - 2 * jMax * vd) +
          6 * af_af * (aMax * aMax - 2 * aMax * jMax * tf + 2 * jMax * vd) +
          ph1
        ) /
          (12 * jMax_jMax * jMax_jMax),
      );
      const tMin = -af / jMax;
      const tMax = Math.min(tf - (2 * aMax - a0) / jMax, -aMin / jMax);
      for (let t of roots) {
        if (t < tMin || t > tMax) continue;
        if (t > EPSILON) {
          const h1 = jMax * t * t + vd;
          const orig =
            (-3 * (a0_p4 + af_p4) +
              4 * (af_p3 + 2 * a0_p3) * aMax -
              24 * af * aMax * jMax_jMax * t * t -
              12 * a0 * aMax * (af_af - 2 * jMax * h1) +
              6 * a0_a0 * (af_af - aMax * aMax - 2 * jMax * h1) +
              6 * af_af * (aMax * aMax - 2 * aMax * jMax * tf + 2 * jMax * h1) -
              12 * jMax * (aMax * aMax * h1 + jMax * h1 * h1 + 2 * aMax * jMax * (pd + jMax * t * t * (t - tf) - tf * vf))) /
            (24 * aMax * jMax_jMax);
          const deriv = (-t * (a0_a0 - af_af + 2 * aMax * (ad - jMax * tf) + aMax * aMax + 3 * aMax * jMax * t + 2 * jMax * h1)) / aMax;
          if (Math.abs(deriv) > EPSILON) t -= orig / deriv;
        }
        const h1 = ((a0_a0 - af_af) / 2 + jMax * (jMax * t * t + vd)) / aMax;
        pt[0] = (-a0 + aMax) / jMax;
        pt[1] = (h1 - aMax) / jMax;
        pt[2] = aMax / jMax;
        pt[3] = tf - (h1 + ad + aMax) / jMax - 2 * t;
        pt[4] = t;
        pt[5] = 0;
        pt[6] = af / jMax + t;
        if (checkRuckigProfileWithTiming(draft, "UDDU", "ACC0_VEL", jMax, vMax, vMin, aMax, aMin)) return true;
      }
    }

    {
      const roots = solveRuckigQuarticMonic(
        (-2 * aMax) / jMax,
        -(a0_a0 + af_af - 2 * (a0 + af) * aMax + aMax * aMax + 2 * jMax * (vd - aMax * tf)) / jMax_jMax,
        0,
        (3 * (a0_p4 + af_p4) -
          4 * (af_p3 + 2 * a0_p3) * aMax +
          6 * a0_a0 * (af_af + aMax * aMax + 2 * jMax * vd) -
          12 * a0 * aMax * (af_af + 2 * jMax * vd) +
          6 * af_af * (aMax * aMax - 2 * aMax * jMax * tf + 2 * jMax * vd) -
          ph1) /
          (12 * jMax_jMax * jMax_jMax),
      );
      const tMin = af / jMax;
      const tMax = Math.min(tf - aMax / jMax, aMax / jMax);
      for (let t of roots) {
        if (t < tMin || t > tMax) continue;
        {
          const h1 = jMax * t * t - vd;
          const orig =
            -(
              3 * (a0_p4 + af_p4) -
              4 * (2 * a0_p3 + af_p3) * aMax +
              24 * af * aMax * jMax_jMax * t * t -
              12 * a0 * aMax * (af_af - 2 * jMax * h1) +
              6 * a0_a0 * (af_af + aMax * aMax - 2 * jMax * h1) +
              6 * af_af * (aMax * aMax - 2 * jMax * (tf * aMax + h1)) +
              12 * jMax * (-aMax * aMax * h1 + jMax * h1 * h1 - 2 * aMax * jMax * (-pd + jMax * t * t * (t - tf) + tf * vf))
            ) /
            (24 * aMax * jMax_jMax);
          const deriv = (t * (a0_a0 + af_af - 2 * jMax * h1 - 2 * (a0 + af + jMax * tf) * aMax + aMax * aMax + 3 * aMax * jMax * t)) / aMax;
          if (Math.abs(deriv) > EPSILON) t -= orig / deriv;
        }
        const h1 = ((a0_a0 + af_af) / 2 + jMax * (vd - jMax * t * t)) / aMax;
        pt[0] = (-a0 + aMax) / jMax;
        pt[1] = (h1 - aMax) / jMax;
        pt[2] = aMax / jMax;
        pt[3] = tf - (h1 - a0 - af + aMax) / jMax - 2 * t;
        pt[4] = t;
        pt[5] = 0;
        pt[6] = -(af / jMax) + t;
        if (checkRuckigProfileWithTiming(draft, "UDUD", "ACC0_VEL", jMax, vMax, vMin, aMax, aMin)) return true;
      }
    }

    return false;
  }

  function timeVel(vMax: number, vMin: number, aMax: number, aMin: number, jMax: number): boolean {
    const tzMin = Math.max(0, -a0 / jMax);
    const tzMax = Math.min((tf - a0 / jMax) / 2, (aMax - a0) / jMax);

    if (Math.abs(v0) < EPSILON && Math.abs(a0) < EPSILON && Math.abs(vf) < EPSILON && Math.abs(af) < EPSILON) {
      const roots = solveRuckigCubic(1, -tf / 2, 0, pd / (2 * jMax));
      for (let t of roots) {
        if (t > tf / 4) continue;
        if (t > EPSILON) {
          const orig = -pd + jMax * t * t * (tf - 2 * t);
          const deriv = 2 * jMax * t * (tf - 3 * t);
          if (Math.abs(deriv) > EPSILON) t -= orig / deriv;
        }
        pt[0] = t;
        pt[1] = 0;
        pt[2] = t;
        pt[3] = tf - 4 * t;
        pt[4] = t;
        pt[5] = 0;
        pt[6] = t;
        if (checkRuckigProfileWithTiming(draft, "UDDU", "VEL", jMax, vMax, vMin, aMax, aMin)) return true;
      }
    } else {
      const p1 = af_af - 2 * jMax * (-2 * af * tf + jMax * tf_tf + 3 * vd);
      const ph1 = af_p3 - 3 * jMax_jMax * g1 - 3 * af * jMax * vd;
      const ph2 = af_p4 + 8 * af_p3 * jMax * tf + 12 * jMax * (3 * jMax * vd_vd - af_af * vd + 2 * af * jMax * (g1 - tf * vd) - 2 * jMax_jMax * tf * g1);
      const ph3 = a0 * (af - jMax * tf);
      const ph4 = jMax * (-ad + jMax * tf);
      if (Math.abs(ph4) > EPSILON) {
        const polynom = [
          1,
          (15 * a0_a0 + af_af + 4 * af * jMax * tf - 16 * ph3 - 2 * jMax * (jMax * tf_tf + 3 * vd)) / (4 * ph4),
          (29 * a0_p3 - 2 * af_p3 - 33 * a0 * ph3 + 6 * jMax_jMax * g1 + 6 * af * jMax * vd + 6 * a0 * p1) / (6 * jMax * ph4),
          (61 * a0_p4 - 76 * a0_a0 * ph3 - 16 * a0 * ph1 + 30 * a0_a0 * p1 + ph2) / (24 * jMax_jMax * ph4),
          (a0 * (7 * a0_p4 - 10 * a0_a0 * ph3 - 4 * a0 * ph1 + 6 * a0_a0 * p1 + ph2)) / (12 * jMax_jMax * jMax * ph4),
          (7 * a0_p6 +
            af_p6 -
            12 * a0_p4 * ph3 +
            48 * af_p3 * jMax_jMax * g1 -
            8 * a0_p3 * ph1 -
            72 * jMax_jMax * jMax * (jMax * g1 * g1 + vd_vd * vd + 2 * af * g1 * vd) -
            6 * af_p4 * jMax * vd +
            36 * af_af * jMax_jMax * vd_vd +
            9 * a0_p4 * p1 +
            3 * a0_a0 * ph2) /
            (144 * jMax_jMax * jMax_jMax * ph4),
        ];
        const deriv = differentiateRuckigMonicPolynomial(polynom);
        const dderiv = differentiateRuckigPolynomial(deriv);
        const dExtremas = solveRuckigQuarticMonic(deriv[1]!, deriv[2]!, deriv[3]!, deriv[4]!);

        const checkRoot = (tIn: number): boolean => {
          let t = tIn;
          const radA = (a0_a0 + af_af) / (2 * jMax_jMax) + (2 * a0 * t + jMax * t * t - vd) / jMax;
          if (radA >= 0) {
            const h1a = Math.sqrt(radA);
            const orig =
              -pd -
              (2 * a0_p3 +
                4 * af_p3 +
                24 * a0 * jMax * t * (af + jMax * (h1a + t - tf)) +
                6 * a0_a0 * (af + jMax * (2 * t - tf)) +
                6 * (a0_a0 + af_af) * jMax * h1a +
                12 * af * jMax * (jMax * t * t - vd) +
                12 * jMax_jMax * (jMax * t * t * (h1a + t - tf) - tf * v0 - h1a * vd)) /
                (12 * jMax_jMax);
            const derivNewton = -(a0 + jMax * t) * (3 * (h1a + t) - 2 * tf + (a0 + 2 * af) / jMax);
            if (Math.abs(derivNewton) > EPSILON) {
              t -= orig / derivNewton;
            }
          }
          if (t < 0 || t > tf) return false;
          const rad = (a0_a0 + af_af) / (2 * jMax_jMax) + (t * (2 * a0 + jMax * t) - vd) / jMax;
          if (rad < 0) return false;
          const h1 = Math.sqrt(rad);
          pt[0] = t;
          pt[1] = 0;
          pt[2] = t + a0 / jMax;
          pt[3] = tf - 2 * (t + h1) - (a0 + af) / jMax;
          pt[4] = h1;
          pt[5] = 0;
          pt[6] = h1 + af / jMax;
          return checkRuckigProfileWithTiming(draft, "UDDU", "VEL", jMax, vMax, vMin, aMax, aMin);
        };

        let tzCurrent = tzMin;
        for (let tz of dExtremas) {
          if (tz >= tzMax) continue;
          const orig = evaluateRuckigPolynomial(deriv, tz);
          const dVal = evaluateRuckigPolynomial(dderiv, tz);
          if (Math.abs(orig) > RUCKIG_ROOT_TOLERANCE && Math.abs(dVal) > EPSILON) tz -= orig / dVal;
          const valNew = evaluateRuckigPolynomial(polynom, tz);
          if (Math.abs(valNew) < 64 * Math.abs(evaluateRuckigPolynomial(dderiv, tz)) * RUCKIG_ROOT_TOLERANCE) {
            if (checkRoot(tz)) return true;
          } else if (evaluateRuckigPolynomial(polynom, tzCurrent) * valNew < 0) {
            if (checkRoot(shrinkRuckigInterval(polynom, tzCurrent, tz))) return true;
          }
          tzCurrent = tz;
        }
        const valMax = evaluateRuckigPolynomial(polynom, tzMax);
        if (evaluateRuckigPolynomial(polynom, tzCurrent) * valMax < 0) {
          if (checkRoot(shrinkRuckigInterval(polynom, tzCurrent, tzMax))) return true;
        } else if (Math.abs(valMax) < 8 * EPSILON) {
          if (checkRoot(tzMax)) return true;
        }
      }
    }

    {
      const ph1 = af_af - 2 * jMax * (2 * af * tf + jMax * tf_tf - 3 * vd);
      const ph2 = af_p3 - 3 * jMax_jMax * g1 + 3 * af * jMax * vd;
      const ph3 = 2 * jMax * tf * g1 + 3 * vd_vd;
      const ph4 = af_p4 - 8 * af_p3 * jMax * tf + 12 * jMax * (jMax * ph3 + af_af * vd + 2 * af * jMax * (g1 - tf * vd));
      const ph5 = af + jMax * tf;
      const polynom = [
        1,
        (5 * a0 - ph5) / jMax,
        (39 * a0_a0 - ph1 - 16 * a0 * ph5) / (4 * jMax_jMax),
        (55 * a0_p3 - 33 * a0_a0 * ph5 - 6 * a0 * ph1 + 2 * ph2) / (6 * jMax_jMax * jMax),
        (101 * a0_p4 + ph4 - 76 * a0_p3 * ph5 - 30 * a0_a0 * ph1 + 16 * a0 * ph2) / (24 * jMax_jMax * jMax_jMax),
        (a0 * (11 * a0_p4 + ph4 - 10 * a0_p3 * ph5 - 6 * a0_a0 * ph1 + 4 * a0 * ph2)) / (12 * jMax_jMax * jMax_jMax * jMax),
        (11 * a0_p6 -
          af_p6 -
          12 * a0_p5 * ph5 -
          48 * af_p3 * jMax_jMax * g1 -
          9 * a0_p4 * ph1 +
          72 * jMax_jMax * jMax * (jMax * g1 * g1 - vd_vd * vd - 2 * af * g1 * vd) -
          6 * af_p4 * jMax * vd -
          36 * af_af * jMax_jMax * vd_vd +
          8 * a0_p3 * ph2 +
          3 * a0_a0 * ph4) /
          (144 * jMax_jMax * jMax_jMax * jMax_jMax),
      ];
      const deriv = differentiateRuckigMonicPolynomial(polynom);
      const dderiv = differentiateRuckigMonicPolynomial(deriv);
      const ddDeriv = differentiateRuckigPolynomial(dderiv);

      let ddTzCurrent = tzMin;
      const intervals: Array<readonly [number, number]> = [];
      for (let tz of solveRuckigQuarticMonic(dderiv[1]!, dderiv[2]!, dderiv[3]!, dderiv[4]!)) {
        if (tz >= tzMax) continue;
        const orig = evaluateRuckigPolynomial(dderiv, tz);
        const ddVal = evaluateRuckigPolynomial(ddDeriv, tz);
        if (Math.abs(orig) > RUCKIG_ROOT_TOLERANCE && Math.abs(ddVal) > EPSILON) tz -= orig / ddVal;
        if (evaluateRuckigPolynomial(deriv, ddTzCurrent) * evaluateRuckigPolynomial(deriv, tz) < 0) intervals.push([ddTzCurrent, tz]);
        ddTzCurrent = tz;
      }
      if (evaluateRuckigPolynomial(deriv, ddTzCurrent) * evaluateRuckigPolynomial(deriv, tzMax) < 0) intervals.push([ddTzCurrent, tzMax]);

      const checkRoot = (tIn: number): boolean => {
        let t = tIn;
        let rad = (af_af - a0_a0) / (2 * jMax_jMax) - ((2 * a0 + jMax * t) * t - vd) / jMax;
        if (rad >= 0) {
          let h1 = Math.sqrt(rad);
          let orig =
            -pd + (af_p3 - a0_p3 + 3 * a0_a0 * jMax * (tf - 2 * t)) / (6 * jMax_jMax) + (2 * a0 + jMax * t) * t * (tf - t) + (jMax * h1 - af) * h1 * h1 + tf * v0;
          let derivNewton = ((a0 + jMax * t) * (2 * (af + jMax * tf) - 3 * jMax * (h1 + t) - a0)) / jMax;
          if (Math.abs(derivNewton) > EPSILON) t -= orig / derivNewton;
          rad = (af_af - a0_a0) / (2 * jMax_jMax) - ((2 * a0 + jMax * t) * t - vd) / jMax;
          if (rad >= 0) {
            h1 = Math.sqrt(rad);
            orig =
              -pd + (af_p3 - a0_p3 + 3 * a0_a0 * jMax * (tf - 2 * t)) / (6 * jMax_jMax) + (2 * a0 + jMax * t) * t * (tf - t) + (jMax * h1 - af) * h1 * h1 + tf * v0;
            if (Math.abs(orig) > 1e-9) {
              derivNewton = ((a0 + jMax * t) * (2 * (af + jMax * tf) - 3 * jMax * (h1 + t) - a0)) / jMax;
              if (Math.abs(derivNewton) > EPSILON) t -= orig / derivNewton;
            }
          }
        }
        rad = (af_af - a0_a0) / (2 * jMax_jMax) - ((2 * a0 + jMax * t) * t - vd) / jMax;
        if (rad < 0) return false;
        const h1 = Math.sqrt(rad);
        pt[0] = t;
        pt[1] = 0;
        pt[2] = t + a0 / jMax;
        pt[3] = tf - 2 * (t + h1) + ad / jMax;
        pt[4] = h1;
        pt[5] = 0;
        pt[6] = h1 - af / jMax;
        return checkRuckigProfileWithTiming(draft, "UDUD", "VEL", jMax, vMax, vMin, aMax, aMin);
      };

      let tzCurrent = tzMin;
      for (const [lo, hi] of intervals) {
        const tz = shrinkRuckigInterval(deriv, lo, hi);
        if (tz >= tzMax) continue;
        const pVal = evaluateRuckigPolynomial(polynom, tz);
        if (Math.abs(pVal) < 64 * Math.abs(evaluateRuckigPolynomial(dderiv, tz)) * RUCKIG_ROOT_TOLERANCE) {
          if (checkRoot(tz)) return true;
        } else if (evaluateRuckigPolynomial(polynom, tzCurrent) * pVal < 0) {
          if (checkRoot(shrinkRuckigInterval(polynom, tzCurrent, tz))) return true;
        }
        tzCurrent = tz;
      }
      if (evaluateRuckigPolynomial(polynom, tzCurrent) * evaluateRuckigPolynomial(polynom, tzMax) < 0) {
        if (checkRoot(shrinkRuckigInterval(polynom, tzCurrent, tzMax))) return true;
      }
    }

    return false;
  }

  function timeAcc0Acc1(vMax: number, vMin: number, aMax: number, aMin: number, jMax: number): boolean {
    if (Math.abs(a0) < EPSILON && Math.abs(af) < EPSILON) {
      const h1 = 2 * aMin * g1 + vd_vd + aMax * (2 * pd + aMin * tf_tf - 2 * tf * vf);
      const h2 = (aMax - aMin) * (-aMin * vd + aMax * (aMin * tf - vd));
      if (Math.abs(h1) <= EPSILON || Math.abs(h2) <= EPSILON) return false;
      const jf = h2 / h1;
      if (Math.abs(jf) <= EPSILON) return false;
      pt[0] = aMax / jf;
      pt[1] = (-2 * aMax * h1 + aMin * aMin * g2) / h2;
      pt[2] = pt[0];
      pt[3] = 0;
      pt[4] = -aMin / jf;
      pt[5] = tf - (2 * pt[0] + pt[1] + 2 * pt[4]);
      pt[6] = pt[4];
      return checkRuckigProfileWithTiming(draft, "UDDU", "ACC0_ACC1", jf, vMax, vMin, aMax, aMin, jMax);
    }

    const inner =
      (aMax - aMin) * (-aMin * vd + aMax * (aMin * tf - vd)) -
      af_af * (aMax * tf - vd) +
      2 * af * aMin * (aMax * tf - vd) +
      a0_a0 * (aMin * tf + v0 - vf) -
      2 * a0 * aMax * (aMin * tf - vd);
    const denom = 6 * (2 * aMin * g1 + vd * vd + aMax * (2 * pd + aMin * tf_tf - 2 * tf * vf));
    const rad =
      144 * inner * inner +
      48 *
        ad *
        (3 * a0_p3 -
          3 * af_p3 +
          12 * aMax * aMin * (-aMax + aMin) +
          4 * af_af * (aMax + 2 * aMin) +
          a0 * (-3 * af_af + 8 * af * (aMin - aMax) + 6 * (aMax * aMax + 2 * aMax * aMin - aMin * aMin)) +
          6 * af * (aMax * aMax - 2 * aMax * aMin - aMin * aMin) +
          a0_a0 * (3 * af - 4 * (2 * aMax + aMin))) *
        (2 * aMin * g1 + vd * vd + aMax * (2 * pd + aMin * tf * tf - 2 * tf * vf));
    if (rad < 0 || Math.abs(denom) <= EPSILON) return false;
    const h1 = Math.sqrt(rad);
    const jf =
      -(
        3 * af_af * aMax * tf -
        3 * a0_a0 * aMin * tf -
        6 * ad * aMax * aMin * tf +
        3 * aMax * aMin * (aMin - aMax) * tf +
        3 * (a0_a0 - af_af) * vd +
        6 * vd * (af * aMin - a0 * aMax) +
        3 * (aMax * aMax - aMin * aMin) * vd +
        h1 / 4
      ) / denom;
    if (Math.abs(jf) <= EPSILON) return false;
    pt[0] = (aMax - a0) / jf;
    pt[1] = (a0_a0 - af_af + 2 * ad * aMin - 2 * (aMax * aMax - 2 * aMax * aMin + aMin * aMin + aMin * jf * tf - jf * vd)) / (2 * (aMax - aMin) * jf);
    pt[2] = aMax / jf;
    pt[3] = 0;
    pt[4] = -aMin / jf;
    pt[5] = tf - (pt[0] + pt[1] + pt[2] + 2 * pt[4] + af / jf);
    pt[6] = pt[4] + af / jf;
    return checkRuckigProfileWithTiming(draft, "UDDU", "ACC0_ACC1", jf, vMax, vMin, aMax, aMin, jMax);
  }

  function timeAcc1(vMax: number, vMin: number, aMax: number, aMin: number, jMax: number): boolean {
    {
      const rad0 =
        (jMax_jMax *
          (a0_p4 +
            af_p4 -
            4 * af_p3 * jMax * tf +
            6 * af_af * jMax_jMax * tf_tf -
            4 * a0_p3 * (af - jMax * tf) +
            6 * a0_a0 * (af - jMax * tf) * (af - jMax * tf) +
            24 * af * jMax_jMax * g1 -
            4 * a0 * (af_p3 - 3 * af_af * jMax * tf + 6 * jMax_jMax * (-pd + tf * vf)) -
            12 * jMax_jMax * (-vd_vd + jMax * tf * g2))) /
        3;
      const denom0 = 2 * jMax * (-ad + jMax * tf);
      if (rad0 >= 0 && Math.abs(denom0) > EPSILON) {
        const h0 = Math.sqrt(rad0) / jMax;
        const rad1 = (a0_a0 + af_af - 2 * a0 * af - 2 * ad * jMax * tf + 2 * h0) / jMax_jMax + tf_tf;
        if (rad1 >= 0) {
          const h1 = Math.sqrt(rad1);
          pt[0] = -(a0_a0 + af_af + 2 * a0 * (jMax * tf - af) - 2 * jMax * vd + h0) / denom0;
          pt[1] = 0;
          pt[2] = (tf - h1) / 2 - ad / (2 * jMax);
          pt[3] = 0;
          pt[4] = 0;
          pt[5] = h1;
          pt[6] = tf - (pt[0] + pt[2] + pt[5]);
          if (checkRuckigProfileWithTiming(draft, "UDDU", "ACC1", jMax, vMax, vMin, aMax, aMin)) return true;
        }
      }
    }

    {
      const rad0 =
        (jMax_jMax *
          (a0_p4 +
            af_p4 +
            4 * (af_p3 - a0_p3) * jMax * tf +
            6 * af_af * jMax_jMax * tf_tf +
            6 * a0_a0 * (af + jMax * tf) * (af + jMax * tf) +
            24 * af * jMax_jMax * g1 -
            4 * a0 * (a0_a0 * af + af_p3 + 3 * af_af * jMax * tf + 6 * jMax_jMax * (-pd + tf * vf)) +
            12 * jMax_jMax * (vd_vd + jMax * tf * g2))) /
        3;
      const denom0 = 2 * jMax * (ad + jMax * tf);
      if (rad0 >= 0 && Math.abs(denom0) > EPSILON) {
        const h0 = Math.sqrt(rad0) / jMax;
        const rad1 = (a0_a0 + af_af - 2 * a0 * af + 2 * ad * jMax * tf + 2 * h0) / jMax_jMax + tf_tf;
        if (rad1 >= 0) {
          const h1 = Math.sqrt(rad1);
          pt[0] = 0;
          pt[1] = 0;
          pt[2] = -(a0_a0 + af_af - 2 * a0 * af + 2 * jMax * (vd - a0 * tf) + h0) / denom0;
          pt[3] = 0;
          pt[4] = ad / (2 * jMax) + (tf - h1) / 2;
          pt[5] = h1;
          pt[6] = tf - (pt[5] + pt[4] + pt[2]);
          if (checkRuckigProfileWithTiming(draft, "UDUD", "ACC1", jMax, vMax, vMin, aMax, aMin)) return true;
        }
      }
    }

    {
      const h0a =
        a0_p3 -
        af_p3 -
        3 * a0_a0 * aMin +
        3 * aMin * aMin * (a0 + jMax * tf) +
        3 * af * aMin * (-aMin - 2 * jMax * tf) -
        3 * af_af * (-aMin - jMax * tf) -
        3 * jMax_jMax * (-2 * pd - aMin * tf_tf + 2 * tf * vf);
      const h0b = a0_a0 + af_af - 2 * (a0 + af) * aMin + 2 * (aMin * aMin - jMax * (-aMin * tf + vd));
      const h0c =
        a0_p4 +
        3 * af_p4 -
        4 * (a0_p3 + 2 * af_p3) * aMin +
        6 * a0_a0 * aMin * aMin +
        6 * af_af * (aMin * aMin - 2 * jMax * vd) +
        12 * jMax * (2 * aMin * jMax * g1 - aMin * aMin * vd + jMax * vd_vd) +
        24 * af * aMin * jMax * vd -
        4 *
          a0 *
          (af_p3 -
            3 * af * aMin * (-aMin - 2 * jMax * tf) +
            3 * af_af * (-aMin - jMax * tf) +
            3 * jMax * (-aMin * aMin * tf + jMax * (-2 * pd - aMin * tf_tf + 2 * tf * vf)));
      const rad = 4 * h0a * h0a - 6 * h0b * h0c;
      const h2 = 6 * jMax * h0b;
      if (rad >= 0 && Math.abs(h2) > EPSILON) {
        const h1 = (Math.abs(jMax) / jMax) * Math.sqrt(rad);
        pt[0] = 0;
        pt[1] = 0;
        pt[2] = (2 * h0a + h1) / h2;
        const denom3 = 2 * jMax * (a0 - aMin - jMax * pt[2]);
        if (Math.abs(denom3) > EPSILON) {
          pt[3] = -(a0_a0 + af_af - 2 * (a0 + af) * aMin + 2 * (aMin * aMin + aMin * jMax * tf - jMax * vd)) / denom3;
          pt[4] = (a0 - aMin) / jMax - pt[2];
          pt[5] = tf - (pt[2] + pt[3] + pt[4] + (af - aMin) / jMax);
          pt[6] = (af - aMin) / jMax;
          if (checkRuckigProfileWithTiming(draft, "UDDU", "ACC1", jMax, vMax, vMin, aMax, aMin)) return true;
        }
      }
    }

    {
      const h0a =
        -a0_p3 +
        af_p3 +
        3 * (a0_a0 - af_af) * aMax -
        3 * ad * aMax * aMax -
        6 * af * aMax * jMax * tf +
        3 * af_af * jMax * tf +
        3 * jMax * (aMax * aMax * tf + jMax * (-2 * pd - aMax * tf_tf + 2 * tf * vf));
      const h0b = a0_a0 - af_af + 2 * ad * aMax + 2 * jMax * (aMax * tf - vd);
      const h0c =
        a0_p4 +
        3 * af_p4 -
        4 * (a0_p3 + 2 * af_p3) * aMax +
        6 * a0_a0 * aMax * aMax -
        24 * af * aMax * jMax * vd +
        12 * jMax * (2 * aMax * jMax * g1 + jMax * vd_vd + aMax * aMax * vd) +
        6 * af_af * (aMax * aMax + 2 * jMax * vd) -
        4 *
          a0 *
          (af_p3 +
            3 * af * aMax * (aMax - 2 * jMax * tf) -
            3 * af_af * (aMax - jMax * tf) +
            3 * jMax * (aMax * aMax * tf + jMax * (-2 * pd - aMax * tf_tf + 2 * tf * vf)));
      const rad = 4 * h0a * h0a - 6 * h0b * h0c;
      const h2 = 6 * jMax * h0b;
      if (rad >= 0 && Math.abs(h2) > EPSILON) {
        const h1 = (Math.abs(jMax) / jMax) * Math.sqrt(rad);
        pt[0] = 0;
        pt[1] = 0;
        pt[2] = -(2 * h0a + h1) / h2;
        pt[3] = (2 * h1) / h2;
        pt[4] = (aMax - a0) / jMax + pt[2];
        pt[5] = tf - (pt[2] + pt[3] + pt[4] + (-af + aMax) / jMax);
        pt[6] = (-af + aMax) / jMax;
        if (checkRuckigProfileWithTiming(draft, "UDUD", "ACC1", jMax, vMax, vMin, aMax, aMin)) return true;
      }
    }

    return false;
  }

  function timeAcc0(vMax: number, vMin: number, aMax: number, aMin: number, jMax: number): boolean {
    {
      const rad = ad_ad / (2 * jMax_jMax) - (ad * (aMax - a0)) / jMax_jMax + (aMax * tf - vd) / jMax;
      if (rad >= 0) {
        const h1 = Math.sqrt(rad);
        pt[0] = (aMax - a0) / jMax;
        pt[1] = tf - ad / jMax - 2 * h1;
        pt[2] = h1;
        pt[3] = 0;
        pt[4] = (af - aMax) / jMax + h1;
        pt[5] = 0;
        pt[6] = 0;
        if (checkRuckigProfileWithTiming(draft, "UDUD", "NONE", jMax, vMax, vMin, aMax, aMin)) return true;
      }
    }

    {
      const h0a = -a0_a0 + af_af - 2 * ad * aMax + 2 * jMax * (aMax * tf - vd);
      const h0b =
        a0_p3 +
        2 * af_p3 -
        6 * af_af * aMax -
        3 * a0_a0 * (af - jMax * tf) -
        3 * a0 * aMax * (aMax - 2 * af + 2 * jMax * tf) -
        3 * jMax * (jMax * (-2 * pd + aMax * tf_tf + 2 * tf * v0) + aMax * (aMax * tf - 2 * vd)) +
        3 * af * (aMax * aMax + 2 * aMax * jMax * tf - 2 * jMax * vd);
      const rad = 4 * h0b * h0b - 18 * h0a * h0a * h0a;
      const h1 = 3 * jMax * h0a;
      if (rad >= 0 && Math.abs(h1) > EPSILON) {
        const h0 = Math.abs(jMax) * Math.sqrt(rad);
        pt[0] = (-a0 + aMax) / jMax;
        pt[1] =
          (-a0_p3 +
            af_p3 +
            af_af * (-6 * aMax + 3 * jMax * tf) +
            a0_a0 * (-3 * af + 6 * aMax + 3 * jMax * tf) +
            6 * af * (aMax * aMax - jMax * vd) +
            3 * a0 * (af_af - 2 * (aMax * aMax + jMax * vd)) -
            6 * jMax * (aMax * (aMax * tf - 2 * vd) + jMax * g2)) /
          h1;
        pt[2] = -(ad + h0 / h1) / (2 * jMax) + tf / 2 - pt[1] / 2;
        pt[3] = h0 / (jMax * h1);
        pt[4] = 0;
        pt[5] = 0;
        pt[6] = tf - (pt[0] + pt[1] + pt[2] + pt[3]);
        if (checkRuckigProfileWithTiming(draft, "UDDU", "NONE", jMax, vMax, vMin, aMax, aMin)) return true;
      }
    }

    {
      const h0a =
        a0_p3 +
        2 * af_p3 -
        6 * (af_af + aMax * aMax) * aMax -
        6 * (a0 + af) * aMax * jMax * tf +
        9 * aMax * aMax * (af + jMax * tf) +
        3 * a0 * aMax * (-2 * af + 3 * aMax) +
        3 * a0_a0 * (af - 2 * aMax + jMax * tf) -
        6 * jMax_jMax * g1 +
        6 * (af - aMax) * jMax * vd -
        3 * aMax * jMax_jMax * tf_tf;
      const h0b = a0_a0 + af_af + 2 * (aMax * aMax - (a0 + af) * aMax + jMax * (vd - aMax * tf));
      const rad = 4 * h0a * h0a - 18 * h0b * h0b * h0b;
      const h2 = 6 * jMax * h0b;
      if (rad >= 0 && Math.abs(h2) > EPSILON) {
        const h1 = (Math.abs(jMax) / jMax) * Math.sqrt(rad);
        pt[0] = (-a0 + aMax) / jMax;
        pt[1] = ad / jMax - 2 * pt[0] - (2 * h0a - h1) / h2 + tf;
        pt[2] = -(2 * h0a + h1) / h2;
        pt[3] = (2 * h0a - h1) / h2;
        pt[4] = tf - (pt[0] + pt[1] + pt[2] + pt[3]);
        pt[5] = 0;
        pt[6] = 0;
        if (checkRuckigProfileWithTiming(draft, "UDDU", "ACC0", jMax, vMax, vMin, aMax, aMin)) return true;
      }
    }

    return false;
  }

  function timeNone(vMax: number, vMin: number, aMax: number, aMin: number, jMax: number): boolean {
    if (Math.abs(v0) < EPSILON && Math.abs(a0) < EPSILON && Math.abs(af) < EPSILON && tf_p3 > EPSILON) {
      const d4 = 4 * pd - tf * vf;
      const h1 = Math.sqrt(tf_tf * vf * vf + d4 * d4);
      const jf = (4 * (4 * pd - 2 * tf * vf + h1)) / tf_p3;
      pt[0] = tf / 4;
      pt[1] = 0;
      pt[2] = 2 * pt[0];
      pt[3] = 0;
      pt[4] = 0;
      pt[5] = 0;
      pt[6] = pt[0];
      if (checkRuckigProfileWithTiming(draft, "UDDU", "NONE", jf, vMax, vMin, aMax, aMin, jMax)) return true;
    }

    if (Math.abs(a0) < EPSILON && Math.abs(af) < EPSILON) {
      const roots = solveRuckigQuarticMonic(
        -2 * tf,
        (2 * vd) / jMax + tf_tf,
        (4 * (pd - tf * vf)) / jMax,
        (vd_vd + jMax * tf * g2) / jMax_jMax,
      );
      for (let t of roots) {
        if (t > tf / 2 || t > (aMax - a0) / jMax) continue;
        if (Math.abs(2 * t - tf) > EPSILON) {
          const h1 = (jMax * t * (t - tf) + vd) / (jMax * (2 * t - tf));
          const h2 = (2 * jMax * t * (t - tf) + jMax * tf_tf - 2 * vd) / (jMax * (2 * t - tf) * (2 * t - tf));
          const orig = (-2 * pd + 2 * tf * v0 + h1 * h1 * jMax * (tf - 2 * t) + jMax * tf * (2 * h1 * t - t * t - (h1 - t) * tf)) / 2;
          const deriv = (jMax * tf * (2 * t - tf) * (h2 - 1)) / 2 + h1 * jMax * (tf - (2 * t - tf) * h2 - h1);
          if (Math.abs(deriv) > EPSILON) t -= orig / deriv;
        }
        if (Math.abs(2 * t - tf) <= EPSILON) continue;
        pt[0] = t;
        pt[1] = 0;
        pt[2] = (jMax * t * (t - tf) + vd) / (jMax * (2 * t - tf));
        pt[3] = tf - 2 * t;
        pt[4] = t - pt[2];
        pt[5] = 0;
        pt[6] = 0;
        if (checkRuckigProfileWithTiming(draft, "UDDU", "NONE", jMax, vMax, vMin, aMax, aMin)) return true;
      }
    }

    // UDUD T 0246
    {
      const q1 = a0_p3 - af_p3 - 3 * af_af * jMax * tf + 9 * af * jMax_jMax * tf_tf - 3 * a0_a0 * (af + jMax * tf) + 3 * a0 * (af + jMax * tf) * (af + jMax * tf) + 3 * jMax_jMax * (8 * pd + jMax * tf_p3 - 8 * tf * vf);
      const rad =
        2 *
        jMax_jMax *
        (2 * q1 * q1 -
          3 *
            (a0_a0 + af_af - 2 * af * jMax * tf - 2 * a0 * (af + jMax * tf) - jMax * (jMax * tf_tf + 4 * v0 - 4 * vf)) *
            (a0_p4 +
              af_p4 +
              4 * af_p3 * jMax * tf +
              6 * af_af * jMax_jMax * tf_tf -
              3 * jMax_jMax * jMax_jMax * tf_p4 -
              4 * a0_p3 * (af + jMax * tf) +
              6 * a0_a0 * (af + jMax * tf) * (af + jMax * tf) -
              12 * af * jMax_jMax * (8 * pd + jMax * tf_p3 - 8 * tf * v0) +
              48 * jMax_jMax * vd_vd +
              48 * jMax_jMax * jMax * tf * g2 -
              4 * a0 * (af_p3 + 3 * af_af * jMax * tf - 9 * af * jMax_jMax * tf_tf - 3 * jMax_jMax * (8 * pd + jMax * tf_p3 - 8 * tf * vf))));
      const h1 = 12 * jMax * (-a0_a0 - af_af + 2 * af * jMax * tf + 2 * a0 * (af + jMax * tf) + jMax * (jMax * tf_tf + 4 * v0 - 4 * vf));
      if (rad >= 0 && Math.abs(h1) > EPSILON) {
        const h0 = Math.sqrt(rad) / jMax;
        const h2 = -4 * a0_p3 + 4 * af_p3 + 12 * a0_a0 * af - 12 * a0 * af_af + 48 * jMax_jMax * pd + 12 * (a0_a0 - af_af) * jMax * tf - 24 * jMax_jMax * tf * (v0 + vf) + 24 * ad * jMax * vd;
        const h3 = 2 * a0_p3 - 2 * af_p3 - 6 * a0_a0 * af + 6 * a0 * af_af;

        pt[0] = (h3 - 48 * jMax_jMax * (tf * vf - pd) - 6 * (a0_a0 + af_af) * jMax * tf + 12 * a0 * af * jMax * tf + 6 * (a0 + 3 * af + jMax * tf) * tf_tf * jMax_jMax - h0) / h1;
        pt[1] = 0;
        pt[2] = (h2 + h0) / h1;
        pt[3] = 0;
        pt[4] = (-h2 + h0) / h1;
        pt[5] = 0;
        pt[6] = (-h3 + 48 * jMax_jMax * (tf * v0 - pd) - 6 * (a0_a0 + af_af) * jMax * tf + 12 * a0 * af * jMax * tf + 6 * (af + 3 * a0 + jMax * tf) * tf_tf * jMax_jMax - h0) / h1;
        if (checkRuckigProfileWithTiming(draft, "UDUD", "NONE", jMax, vMax, vMin, aMax, aMin)) return true;
      }
    }

    // T 0234
    {
      const ph1 = af + jMax * tf;
      const roots = solveRuckigQuarticMonic(
        (-2 * (ad + jMax * tf)) / jMax,
        (2 * (a0_a0 + af_af + jMax * (af * tf + vd) - 2 * a0 * ph1)) / jMax_jMax + tf_tf,
        (2 * (a0_p3 - af_p3 - 3 * af_af * jMax * tf + 3 * a0 * ph1 * (ph1 - a0) - 6 * jMax_jMax * (-pd + tf * vf))) / (3 * jMax_jMax * jMax),
        (a0_p4 +
          af_p4 +
          4 * af_p3 * jMax * tf -
          4 * a0_p3 * ph1 +
          6 * a0_a0 * ph1 * ph1 +
          24 * jMax_jMax * af * g1 -
          4 * a0 * (af_p3 + 3 * af_af * jMax * tf + 6 * jMax_jMax * (-pd + tf * vf)) +
          6 * jMax_jMax * af_af * tf_tf +
          12 * jMax_jMax * (vd_vd + jMax * tf * g2)) /
          (12 * jMax_jMax * jMax_jMax),
      );
      const tMin = ad / jMax;
      const tMax = Math.min((aMax - a0) / jMax, (ad / jMax + tf) / 2);
      for (let t of roots) {
        if (t < tMin || t > tMax) continue;
        {
          const h0 = jMax * (2 * t - tf) - ad;
          if (Math.abs(h0) > EPSILON) {
            const h1 = (ad_ad - 2 * af * jMax * t + 2 * a0 * jMax * (t - tf) + 2 * jMax * (jMax * t * (t - tf) + vd)) / (2 * jMax * h0);
            const h2 = (-ad_ad + 2 * jMax_jMax * (tf_tf + t * (t - tf)) + (a0 + af) * jMax * tf - ad * h0 - 2 * jMax * vd) / (h0 * h0);
            const orig =
              (-a0_p3 +
                af_p3 +
                3 * ad_ad * jMax * (h1 - t) +
                3 * ad * jMax_jMax * (h1 - t) * (h1 - t) -
                3 * a0 * af * ad +
                3 * jMax_jMax * (a0 * tf_tf - 2 * pd + 2 * tf * v0 + h1 * h1 * jMax * (tf - 2 * t) + jMax * tf * (2 * h1 * t - t * t - (h1 - t) * tf))) /
              (6 * jMax_jMax);
            const deriv = (h0 * (-ad + jMax * tf) * (h2 - 1)) / (2 * jMax) + h1 * (-ad + jMax * (tf - h1) - h0 * h2);
            if (Math.abs(deriv) > EPSILON) t -= orig / deriv;
          }
        }
        const denom2 = 2 * jMax * (-ad + jMax * (2 * t - tf));
        if (Math.abs(denom2) <= EPSILON) continue;
        pt[0] = t;
        pt[1] = 0;
        pt[2] = (ad_ad + 2 * jMax * (-a0 * tf - ad * t + jMax * t * (t - tf) + vd)) / denom2;
        pt[3] = ad / jMax + tf - 2 * t;
        pt[4] = tf - (t + pt[2] + pt[3]);
        pt[5] = 0;
        pt[6] = 0;
        if (checkRuckigProfileWithTiming(draft, "UDDU", "NONE", jMax, vMax, vMin, aMax, aMin)) return true;
      }
    }

    // T 3456
    {
      const h1 = 3 * jMax * (ad_ad + 2 * jMax * (a0 * tf - vd));
      const h2 = ad_ad + 2 * jMax * (a0 * tf - vd);
      const q = 2 * (a0_p3 - af_p3) - 6 * a0_a0 * (af - jMax * tf) + 6 * jMax_jMax * g1 + 3 * a0 * (2 * af_af - 2 * jMax * af * tf + jMax_jMax * tf_tf) + 6 * ad * jMax * vd;
      const rad = 4 * q * q - 18 * h2 * h2 * h2;
      if (rad >= 0 && Math.abs(h1) > EPSILON) {
        const h0 = ((Math.sqrt(rad) / h1) * Math.abs(jMax)) / jMax;
        pt[0] = 0;
        pt[1] = 0;
        pt[2] = 0;
        pt[3] = (af_p3 - a0_p3 + 3 * (af_af - a0_a0) * jMax * tf - 3 * ad * (a0 * af + 2 * jMax * vd) - 6 * jMax_jMax * g2) / h1;
        pt[4] = (tf - pt[3] - h0) / 2 - ad / (2 * jMax);
        pt[5] = h0;
        pt[6] = (tf - pt[3] + ad / jMax - h0) / 2;
        if (checkRuckigProfileWithTiming(draft, "UDDU", "NONE", jMax, vMax, vMin, aMax, aMin)) return true;
      }
    }

    // T 2346
    {
      const ph1 = ad_ad + 2 * (af + a0) * jMax * tf - jMax * (jMax * tf_tf + 4 * vd);
      if (Math.abs(ph1) > EPSILON) {
        const ph2 = jMax * tf_tf * g1 - vd * (-2 * pd - tf * v0 + 3 * tf * vf);
        const ph3 = 5 * af_af - 8 * af * jMax * tf + 2 * jMax * (2 * jMax * tf_tf - vd);
        const ph4 = jMax_jMax * tf_p4 - 2 * vd_vd + 8 * jMax * tf * (-pd + tf * vf);
        const ph5 = 5 * af_p4 - 8 * af_p3 * jMax * tf - 12 * af_af * jMax * (jMax * tf_tf + vd) + 24 * af * jMax_jMax * (-2 * pd + jMax * tf_p3 + 2 * tf * vf) - 6 * jMax_jMax * ph4;
        const ph6 = -vd_vd + jMax * tf * (-2 * pd + 3 * tf * v0 - tf * vf) - af * g2;

        const roots = solveRuckigQuarticMonic(
          -(4 * (a0_p3 - af_p3) - 12 * a0_a0 * (af - jMax * tf) + 6 * a0 * (2 * af_af - 2 * af * jMax * tf + jMax * (jMax * tf_tf - 2 * vd)) + 6 * af * jMax * (3 * jMax * tf_tf + 2 * vd) - 6 * jMax_jMax * (-4 * pd + jMax * tf_p3 - 2 * tf * v0 + 6 * tf * vf)) /
            (3 * jMax * ph1),
          -(-a0_p4 - af_p4 + 4 * a0_p3 * (af - jMax * tf) + a0_a0 * (-6 * af_af + 8 * af * jMax * tf - 4 * jMax * (jMax * tf_tf - vd)) + 2 * af_af * jMax * (jMax * tf_tf + 2 * vd) - 4 * af * jMax_jMax * (-3 * pd + jMax * tf_p3 + 2 * tf * v0 + tf * vf) + jMax_jMax * (jMax_jMax * tf_p4 - 8 * vd_vd + 4 * jMax * tf * (-3 * pd + tf * v0 + 2 * tf * vf)) + 2 * a0 * (2 * af_p3 - 2 * af_af * jMax * tf + af * jMax * (-3 * jMax * tf_tf - 4 * vd) + jMax_jMax * (-6 * pd + jMax * tf_p3 - 4 * tf * v0 + 10 * tf * vf))) /
            (jMax_jMax * ph1),
          -(a0_p5 - af_p5 + af_p4 * jMax * tf - 5 * a0_p4 * (af - jMax * tf) + 2 * a0_p3 * ph3 + 4 * af_p3 * jMax * (jMax * tf_tf + vd) + 12 * jMax_jMax * af * ph6 - 2 * a0_a0 * (5 * af_p3 - 9 * af_af * jMax * tf - 6 * af * jMax * vd + 6 * jMax_jMax * (-2 * pd - tf * v0 + 3 * tf * vf)) - 12 * jMax_jMax * jMax * ph2 + a0 * ph5) /
            (3 * jMax_jMax * jMax * ph1),
          -(-a0_p6 - af_p6 + 6 * a0_p5 * (af - jMax * tf) - 48 * af_p3 * jMax_jMax * g1 + 72 * jMax_jMax * jMax * (jMax * g1 * g1 + vd_vd * vd + 2 * af * g1 * vd) - 3 * a0_p4 * ph3 - 36 * af_af * jMax_jMax * vd_vd + 6 * af_p4 * jMax * vd + 4 * a0_p3 * (5 * af_p3 - 9 * af_af * jMax * tf - 6 * af * jMax * vd + 6 * jMax_jMax * (-2 * pd - tf * v0 + 3 * tf * vf)) - 3 * a0_a0 * ph5 + 6 * a0 * (af_p5 - af_p4 * jMax * tf - 4 * af_p3 * jMax * (jMax * tf_tf + vd) + 12 * jMax_jMax * (-af * ph6 + jMax * ph2))) /
            (18 * jMax_jMax * jMax_jMax * ph1),
        );
        const tMax = (a0 - aMin) / jMax;
        for (let t of roots) {
          if (t > tMax) continue;
          {
            const h1 = ad_ad / 2 + jMax * (af * t + (jMax * t - a0) * (t - tf) - vd);
            if (h1 >= 0) {
              const h2 = -ad + jMax * (tf - 2 * t);
              const h3 = Math.sqrt(h1);
              const orig =
                (af_p3 - a0_p3 + 3 * af * jMax * t * (af + jMax * t) + 3 * a0_a0 * (af + jMax * t) - 3 * a0 * (af_af + 2 * af * jMax * t + jMax_jMax * (t * t - tf_tf)) + 3 * jMax_jMax * (-2 * pd + jMax * t * (t - tf) * tf + 2 * tf * v0)) /
                  (6 * jMax_jMax) -
                (h3 * h3 * h3) / (jMax * Math.abs(jMax)) +
                ((-ad - jMax * t) * h1) / jMax_jMax;
              const deriv = ((6 * jMax * h2 * h3) / Math.abs(jMax) + 2 * (-ad - jMax * tf) * h2 - 2 * (3 * ad_ad + af * jMax * (8 * t - 2 * tf) + 4 * a0 * jMax * (-2 * t + tf) + 2 * jMax * (jMax * t * (3 * t - 2 * tf) - vd))) / (4 * jMax);
              if (Math.abs(deriv) > EPSILON) t -= orig / deriv;
            }
          }
          const rad = 2 * ad_ad + 4 * jMax * (ad * t + a0 * tf + jMax * t * (t - tf) - vd);
          if (rad < 0) continue;
          const h1 = Math.sqrt(rad) / Math.abs(jMax);
          pt[0] = 0;
          pt[1] = 0;
          pt[2] = t;
          pt[3] = tf - 2 * t - ad / jMax - h1;
          pt[4] = h1 / 2;
          pt[5] = 0;
          pt[6] = tf - (t + pt[3] + pt[4]);
          if (checkRuckigProfileWithTiming(draft, "UDDU", "NONE", jMax, vMax, vMin, aMax, aMin)) return true;
        }
      }
    }

    // T 0124
    {
      const ph0 = -2 * pd - tf * v0 + 3 * tf * vf;
      const ph1 = -ad + jMax * tf;
      if (Math.abs(ph1) > EPSILON) {
        const ph2 = jMax * tf_tf * g1 - vd * ph0;
        const ph3 = 5 * af_af + 2 * jMax * (2 * jMax * tf_tf - vd - 4 * af * tf);
        const ph4 = jMax_jMax * tf_p4 - 2 * vd_vd + 8 * jMax * tf * (-pd + tf * vf);
        const ph5 = 5 * af_p4 - 8 * af_p3 * jMax * tf - 12 * af_af * jMax * (jMax * tf_tf + vd) + 24 * af * jMax_jMax * (-2 * pd + jMax * tf_p3 + 2 * tf * vf) - 6 * jMax_jMax * ph4;
        const ph6 = -vd_vd + jMax * tf * (-2 * pd + 3 * tf * v0 - tf * vf);
        const ph7 = 3 * jMax_jMax * ph1 * ph1;

        const roots = solveRuckigQuarticMonic(
          (4 * af * tf - 2 * jMax * tf_tf - 4 * vd) / ph1,
          (-2 * (a0_p4 + af_p4) + 8 * af_p3 * jMax * tf + 6 * af_af * jMax_jMax * tf_tf + 8 * a0_p3 * (af - jMax * tf) - 12 * a0_a0 * (af - jMax * tf) * (af - jMax * tf) - 12 * af * jMax_jMax * (-pd + jMax * tf_p3 - 2 * tf * v0 + 3 * tf * vf) + 2 * a0 * (4 * af_p3 - 12 * af_af * jMax * tf + 9 * af * jMax_jMax * tf_tf - 3 * jMax_jMax * (2 * pd + jMax * tf_p3 - 2 * tf * vf)) + 3 * jMax_jMax * (jMax_jMax * tf_p4 + 4 * vd_vd - 4 * jMax * tf * (pd + tf * v0 - 2 * tf * vf))) /
            ph7,
          (-a0_p5 + af_p5 - af_p4 * jMax * tf + 5 * a0_p4 * (af - jMax * tf) - 2 * a0_p3 * ph3 - 4 * af_p3 * jMax * (jMax * tf_tf + vd) + 12 * af_af * jMax_jMax * g2 - 12 * af * jMax_jMax * ph6 + 2 * a0_a0 * (5 * af_p3 - 9 * af_af * jMax * tf - 6 * af * jMax * vd + 6 * jMax_jMax * ph0) + 12 * jMax_jMax * jMax * ph2 + a0 * (-5 * af_p4 + 8 * af_p3 * jMax * tf + 12 * af_af * jMax * (jMax * tf_tf + vd) - 24 * af * jMax_jMax * (-2 * pd + jMax * tf_p3 + 2 * tf * vf) + 6 * jMax_jMax * ph4)) /
            (jMax * ph7),
          -(a0_p6 + af_p6 - 6 * a0_p5 * (af - jMax * tf) + 48 * af_p3 * jMax_jMax * g1 - 72 * jMax_jMax * jMax * (jMax * g1 * g1 + vd_vd * vd + 2 * af * g1 * vd) + 3 * a0_p4 * ph3 - 6 * af_p4 * jMax * vd + 36 * af_af * jMax_jMax * vd_vd - 4 * a0_p3 * (5 * af_p3 - 9 * af_af * jMax * tf - 6 * af * jMax * vd + 6 * jMax_jMax * ph0) + 3 * a0_a0 * ph5 - 6 * a0 * (af_p5 - af_p4 * jMax * tf - 4 * af_p3 * jMax * (jMax * tf_tf + vd) + 12 * jMax_jMax * (af_af * g2 - af * ph6 + jMax * ph2))) /
            (6 * jMax_jMax * ph7),
        );
        for (const t of roots) {
          if (t > tf || t > (aMax - a0) / jMax) continue;
          const rad = ad_ad / (2 * jMax_jMax) + (a0 * (t + tf) - af * t + jMax * t * tf - vd) / jMax;
          if (rad < 0) continue;
          const h1 = Math.sqrt(rad);
          pt[0] = t;
          pt[1] = tf - ad / jMax - 2 * h1;
          pt[2] = h1;
          pt[3] = 0;
          pt[4] = ad / jMax + h1 - t;
          pt[5] = 0;
          pt[6] = 0;
          if (checkRuckigProfileWithTiming(draft, "UDUD", "NONE", jMax, vMax, vMin, aMax, aMin)) return true;
        }
      }
    }

    // 3-step UZD
    {
      const rad = -ad_ad + jMax * (2 * (a0 + af) * tf - 4 * vd + jMax * tf_tf);
      if (rad >= 0) {
        const h1 = Math.sqrt(rad) / Math.abs(jMax);
        pt[0] = (tf - h1 + ad / jMax) / 2;
        pt[1] = h1;
        pt[2] = (tf - h1 - ad / jMax) / 2;
        pt[3] = 0;
        pt[4] = 0;
        pt[5] = 0;
        pt[6] = 0;
        if (checkRuckigProfileWithTiming(draft, "UDDU", "NONE", jMax, vMax, vMin, aMax, aMin)) return true;
      }
    }

    // 3-step UZU
    {
      const roots = solveRuckigCubic(
        ad_ad,
        ad_ad * tf,
        (a0_a0 + af_af + 10 * a0 * af) * tf_tf + 24 * (tf * (af * v0 - a0 * vf) - pd * ad) + 12 * vd_vd,
        -3 * tf * ((a0_a0 + af_af + 2 * a0 * af) * tf_tf - 4 * vd * (a0 + af) * tf + 4 * vd_vd),
      );
      for (const t of roots) {
        if (t > tf || Math.abs(tf - t) <= EPSILON || Math.abs(t) <= EPSILON) continue;
        const jf = ad / (tf - t);
        if (Math.abs(jf) <= EPSILON) continue;
        pt[0] = (2 * (vd - a0 * tf) + ad * (t - tf)) / (2 * jf * t);
        pt[1] = t;
        pt[2] = 0;
        pt[3] = 0;
        pt[4] = 0;
        pt[5] = 0;
        pt[6] = tf - (pt[0] + pt[1]);
        if (checkRuckigProfileWithTiming(draft, "UDDU", "NONE", jf, vMax, vMin, aMax, aMin, jMax)) return true;
      }
    }

    // 3-step UDU
    {
      const denom = 4 * (ad - jMax * tf);
      if (Math.abs(denom) > EPSILON) {
        pt[0] = (ad_ad / jMax + 2 * (a0 + af) * tf - jMax * tf_tf - 4 * vd) / denom;
        pt[1] = 0;
        pt[2] = -ad / (2 * jMax) + tf / 2;
        pt[3] = 0;
        pt[4] = 0;
        pt[5] = 0;
        pt[6] = tf - (pt[0] + pt[2]);
        if (checkRuckigProfileWithTiming(draft, "UDDU", "NONE", jMax, vMax, vMin, aMax, aMin)) return true;
      }
    }

    return false;
  }

  const upFirst = pd > tf * v0;
  const vMax = upFirst ? _vMax : _vMin;
  const vMin = upFirst ? _vMin : _vMax;
  const aMax = upFirst ? _aMax : _aMin;
  const aMin = upFirst ? _aMin : _aMax;
  const jMax = upFirst ? _jMax : -_jMax;

  const found =
    timeAcc0Acc1Vel(vMax, vMin, aMax, aMin, jMax) ||
    timeVel(vMax, vMin, aMax, aMin, jMax) ||
    timeAcc0Vel(vMax, vMin, aMax, aMin, jMax) ||
    timeAcc1Vel(vMax, vMin, aMax, aMin, jMax) ||
    timeAcc0Acc1Vel(vMin, vMax, aMin, aMax, -jMax) ||
    timeVel(vMin, vMax, aMin, aMax, -jMax) ||
    timeAcc0Vel(vMin, vMax, aMin, aMax, -jMax) ||
    timeAcc1Vel(vMin, vMax, aMin, aMax, -jMax) ||
    timeAcc0Acc1(vMax, vMin, aMax, aMin, jMax) ||
    timeAcc0(vMax, vMin, aMax, aMin, jMax) ||
    timeAcc1(vMax, vMin, aMax, aMin, jMax) ||
    timeNone(vMax, vMin, aMax, aMin, jMax) ||
    timeAcc0Acc1(vMin, vMax, aMin, aMax, -jMax) ||
    timeAcc0(vMin, vMax, aMin, aMax, -jMax) ||
    timeAcc1(vMin, vMax, aMin, aMax, -jMax) ||
    timeNone(vMin, vMax, aMin, aMax, -jMax);

  return found ? snapshotRuckigProfile(draft) : null;
}
