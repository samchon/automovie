import type { AutoMovieCoreMotionProfile as Profile } from "../../../motion/evaluation/AutoMovieCoreMotionProfile";
import type { IMotionTransferSolution } from "./IMotionTransferSolution";
import type { MotionTransferControl } from "./MotionTransferControl";
import type { MotionTransferLimits } from "./MotionTransferLimits";
import { buildTransferSolution } from "./buildTransferSolution";
import { MOTION_TRANSFER_ROOT_TOLERANCE } from "./roots/MOTION_TRANSFER_ROOT_TOLERANCE";
import { deriveMonicMotionTransferPolynomial } from "./roots/deriveMonicMotionTransferPolynomial";
import { deriveMotionTransferPolynomial } from "./roots/deriveMotionTransferPolynomial";
import { evaluateMotionTransferPolynomial } from "./roots/evaluateMotionTransferPolynomial";
import { refineBracketedMotionTransferRoot } from "./roots/refineBracketedMotionTransferRoot";
import { solveMotionTransferCubic } from "./roots/solveMotionTransferCubic";
import { solveMotionTransferQuartic } from "./roots/solveMotionTransferQuartic";
import { squareMotionTransferValue } from "./squareMotionTransferValue";

/** Solve the seven section durations at the selected common end time. */
export function durationTransferProfile(
  joint: Profile.ITransferJoint,
  tf: number,
): IMotionTransferSolution | undefined {
  const { from, to } = joint;
  const v0 = from.rate;
  const a0 = from.acceleration;
  const vf = to.rate;
  const af = to.acceleration;
  const pd = to.value - from.value;
  const vf_vf = vf * vf;
  const a0_a0 = a0 * a0;
  const af_af = af * af;
  const a0_p3 = a0 * a0_a0;
  const a0_p4 = a0_a0 * a0_a0;
  const af_p3 = af * af_af;
  const af_p4 = af_af * af_af;
  const jMax_jMax = joint.jerk * joint.jerk;
  const times = new Array<number>(7).fill(0);
  let candidate: IMotionTransferSolution | undefined;
  const tf_tf = tf * tf;
  const tf_p3 = tf_tf * tf;
  const tf_p4 = tf_tf * tf_tf;
  const vd = vf - v0;
  const vd_vd = vd * vd;
  const ad = af - a0;
  const ad_ad = ad * ad;
  const a0_p5 = a0_p3 * a0_a0;
  const a0_p6 = a0_p4 * a0_a0;
  const af_p5 = af_p3 * af_af;
  const af_p6 = af_p4 * af_af;
  const g1 = tf * v0 - pd;
  const g2 = tf * (v0 + vf) - 2 * pd;

  function check(
    control: MotionTransferControl,
    limits: MotionTransferLimits,
    jerk: number,
    vMax: number,
    vMin: number,
    aMax: number,
    aMin: number,
    maximumJerk = joint.jerk,
  ): boolean {
    if (!(Math.abs(jerk) <= Math.abs(maximumJerk) + 1e-12)) return false;
    candidate = buildTransferSolution(
      joint, times, control, limits, jerk, vMax, vMin, aMax, aMin, tf,
    );
    return candidate !== undefined;
  }

  function bothAccelerationsWithCruise(
    vMax: number,
    vMin: number,
    aMax: number,
    aMin: number,
    jMax: number,
  ): boolean {
    // Profile UDDU, Solution 1
    if ((2 * (aMax - aMin) + ad) / jMax < tf) {
      const h1: number = Math.sqrt((a0_p4 + af_p4 - 4 * a0_p3 * (2 * aMax + aMin) / 3 - 4 * af_p3 * (aMax + 2 * aMin) / 3 +
        2 * (a0_a0 - af_af) * aMax * aMax + (4 * a0 * aMax - 2 * a0_a0) * (af_af - 2 * af * aMin + (aMin - aMax) * aMin +
        2 * jMax * (aMin * tf - vd)) + 2 * af_af * (aMin * aMin + 2 * jMax * (aMax * tf - vd)) + 4 * jMax * (2 * aMin *
        (af * vd + jMax * g1) + (aMax * aMax - aMin * aMin) * vd + jMax * vd_vd) + 8 * aMax * jMax_jMax * (pd - tf * vf)) /
        (aMax * aMin) + 4 * af_af + 2 * a0_a0 + (4 * af + aMax - aMin) * (aMax - aMin) + 4 * jMax * (aMin - aMax + jMax *
        tf - 2 * af) * tf) * Math.abs(jMax) / jMax;

      times[0] = (-a0 + aMax) / jMax;
      times[1] = (-(af_af - a0_a0 +
        2 * aMax * aMax +
        aMin * (aMin -
        2 * ad -
        3 * aMax) +
        2 * jMax * (aMin * tf -
        vd)) +
        aMin * h1) / (2 * (aMax - aMin) * jMax);
      times[2] = aMax / jMax;
      times[3] = (aMin - aMax + h1) / (2 * jMax);
      times[4] = -aMin / jMax;
      times[5] =
        tf - (times[0] +
        times[1] +
        times[2] +
        times[3] +
        2 * times[4] +
        af / jMax);
      times[6] = times[4] + af / jMax;

      if (check("UDDU", "ACC0_ACC1_VEL", jMax, vMax, vMin, aMax, aMin)) {
        return true;
      }
    }

    // Profile UDUD
    if ((-a0 + 4 * aMax - af) / jMax < tf) {
      times[0] = (-a0 + aMax) / jMax;
      times[1] = (3 * (a0_p4 +
        af_p4) - 4 * (a0_p3 +
        af_p3) * aMax - 4 * af_p3 * aMax + 24 * (a0 +
        af) * aMax * aMax *
        aMax - 6 * (af_af +
          a0_a0) * (aMax * aMax -
          2 * jMax * vd) + 6 * a0_a0 * (af_af - 2 * af * aMax - 2 * aMax * jMax *
        tf) - 12 * aMax * aMax * (2 * aMax * aMax - 2 * aMax * jMax * tf +
          jMax * vd) - 24 * af * aMax * jMax * vd + 12 *
        jMax_jMax * (2 * aMax * g1 +
          vd_vd)) / (12 * aMax * jMax * (a0_a0 + af_af - 2 * (a0 +
          af) * aMax + 2 * (aMax *
        aMax - aMax * jMax * tf + jMax * vd)));
      times[2] = aMax / jMax;
      times[3] =
        (-a0_a0 - af_af + 2 * aMax * (a0 + af -
        2 * aMax) -
        2 * jMax * vd) / (2 *
        aMax *
        jMax) + tf;
      times[4] = times[2];
      times[5] =
        tf - (times[0] + times[1] + times[2] + times[3] + 2 * times[4] -
        af / jMax);
      times[6] = times[4] - af / jMax;

      if (check("UDUD", "ACC0_ACC1_VEL", jMax, vMax, vMin, aMax, aMin)) {
        return true;
      }
    }

    return false;
  }

  function finalAccelerationWithCruise(
    vMax: number,
    vMin: number,
    aMax: number,
    aMin: number,
    jMax: number,
  ): boolean {
    // Profile UDDU
    {
      const ph1: number = a0_a0 + af_af -
        aMin * (a0 + 2 * af -
        aMin) -
        2 * jMax * (vd -
        aMin * tf);
      const ph2: number = 2 * aMin * (jMax * g1 +
        af * vd) - aMin * aMin * vd +
        jMax * vd_vd;
      const ph3: number = af_af + aMin * (aMin -
        2 * af) -
        2 * jMax * (vd -
        aMin * tf);

      const polynom: number[] = new Array<number>(4);
      polynom[0] = (2 * (2 * a0 - aMin)) / jMax;
      polynom[1] = (4 * a0_a0 + ph1 - 3 * a0 * aMin) / jMax_jMax;
      polynom[2] = (2 * a0 * ph1) / (jMax_jMax * jMax);
      polynom[3] = (3 * (a0_p4 +
        af_p4) - 4 * (a0_p3 +
        2 * af_p3) * aMin + 6 * af_af * (aMin * aMin -
        2 * jMax * vd) + 12 *
        jMax * ph2 + 6 * a0_a0 * ph3) / (12 * jMax_jMax * jMax_jMax);

      const t_min: number = -a0 / jMax;
      const t_max: number = Math.min(
        (tf + 2 * aMin / jMax - (a0 + af) / jMax) / 2,
        (aMax - a0) / jMax,
      );

      const roots: number[] = solveMotionTransferQuartic(
        polynom[0],
        polynom[1],
        polynom[2],
        polynom[3],
      );
      for (let t of roots) {
        if (t < t_min || t > t_max) {
          continue;
        }

        // Single Newton step (regarding pd)
        if (Math.abs(a0 + jMax * t) > 16 * Number.EPSILON) {
          const h0: number = jMax * t * t;
          const orig: number = -pd + (3 * (a0_p4 +
            af_p4) - 8 * af_p3 * aMin - 4 * a0_p3 * aMin + 6 * af_af * (aMin * aMin +
            2 * jMax * (h0 -
              vd)) + 6 * a0_a0 * (af_af - 2 * af * aMin + aMin * aMin + 2 * aMin * jMax * (-2 * t +
              tf) + 2 *
            jMax * (5 * h0 -
              vd)) + 24 * a0 * jMax * t * (a0_a0 + af_af - 2 * af * aMin + aMin * aMin + 2 * jMax * (aMin *
            (-t +
              tf) + h0 - vd)) - 24 * af * aMin * jMax * (h0 -
              vd) + 12 * jMax * (aMin * aMin * (h0 -
              vd) + jMax * (h0 -
            vd) * (h0 -
              vd))) / (24 *
              aMin *
              jMax_jMax) + h0 * (tf -
              t) + tf * v0;
          const deriv: number = (a0 +
            jMax * t) * ((a0_a0 +
            af_af) / (aMin *
            jMax) + (aMin -
            a0 -
            2 * af) / jMax + (4 * a0 *
            t + 2 * h0 - 2 * vd) / aMin + 2 * tf - 3 * t);

          t -= orig / deriv;
        }

        const h1: number = -((a0_a0 +
          af_af) / 2 +
          jMax * (-vd +
          2 * a0 * t +
          jMax * t * t)) /
          aMin;

        times[0] = t;
        times[1] = 0;
        times[2] = a0 / jMax + t;
        times[3] = tf - (h1 - aMin + a0 + af) / jMax - 2 * t;
        times[4] = -aMin / jMax;
        times[5] = (h1 + aMin) / jMax;
        times[6] = times[4] + af / jMax;

        if (check("UDDU", "ACC1_VEL", jMax, vMax, vMin, aMax, aMin)) {
          return true;
        }
      }
    }

    // Profile UDUD
    {
      const ph1: number = a0_a0 - af_af + (2 * af -
        a0) * aMax -
        aMax * aMax -
        2 * jMax * (vd -
        aMax * tf);
      const ph2: number = aMax * aMax + 2 * jMax * vd;
      const ph3: number = af_af + ph2 - 2 * aMax * (af + jMax * tf);
      const ph4: number = 2 * aMax * jMax * g1 +
        aMax * aMax * vd +
        jMax * vd_vd;

      const polynom: number[] = new Array<number>(4);
      polynom[0] = (4 * a0 - 2 * aMax) / jMax;
      polynom[1] = (4 * a0_a0 - 3 * a0 * aMax + ph1) / jMax_jMax;
      polynom[2] = (2 * a0 * ph1) / (jMax_jMax * jMax);
      polynom[3] = (3 * (a0_p4 +
        af_p4) - 4 * (a0_p3 +
        2 * af_p3) * aMax - 24 * af * aMax * jMax * vd + 12 * jMax * ph4 -
        6 * a0_a0 * ph3 + 6 * af_af * ph2) / (12 * jMax_jMax * jMax_jMax);

      const t_min: number = -a0 / jMax;
      const t_max: number = Math.min(
        (tf + ad / jMax - 2 * aMax / jMax) / 2,
        (aMax - a0) / jMax,
      );

      const roots: number[] = solveMotionTransferQuartic(
        polynom[0],
        polynom[1],
        polynom[2],
        polynom[3],
      );
      for (const t of roots) {
        if (t > t_max || t < t_min) {
          continue;
        }

        const h1: number = ((a0_a0 -
          af_af) / 2 + jMax_jMax * t * t -
          jMax * (vd -
          2 * a0 * t)) /
          aMax;

        times[0] = t;
        times[1] = 0;
        times[2] = t + a0 / jMax;
        times[3] = tf + (h1 + ad - aMax) / jMax - 2 * t;
        times[4] = aMax / jMax;
        times[5] = -(h1 + aMax) / jMax;
        times[6] = times[4] - af / jMax;

        if (check("UDUD", "ACC1_VEL", jMax, vMax, vMin, aMax, aMin)) {
          return true;
        }
      }
    }

    return false;
  }

  function initialAccelerationWithCruise(
    vMax: number,
    vMin: number,
    aMax: number,
    aMin: number,
    jMax: number,
  ): boolean {
    if (tf < Math.max((-a0 + aMax) / jMax, 0.0) + Math.max(aMax / jMax, 0.0)) {
      return false;
    }

    const ph1: number = 12 *
      jMax *
      (-aMax * aMax * vd - jMax * vd_vd +
      2 * aMax * jMax * (-pd +
      tf * vf));

    // Profile UDDU
    {
      const polynom: number[] = new Array<number>(4);
      polynom[0] = (2 * aMax) / jMax;
      polynom[1] =
        (a0_a0 - af_af +
        2 * ad * aMax +
        aMax * aMax +
        2 * jMax * (vd -
        aMax * tf)) / jMax_jMax;
      polynom[2] = 0;
      polynom[3] = -(-3 * (a0_p4 +
        af_p4) + 4 * (af_p3 +
        2 * a0_p3) * aMax - 12 * a0 * aMax * (af_af -
        2 * jMax * vd) + 6 *
        a0_a0 * (af_af -
          aMax * aMax -
          2 * jMax * vd) + 6 * af_af * (aMax * aMax - 2 * aMax * jMax * tf +
          2 * jMax * vd) +
        ph1) / (12 * jMax_jMax * jMax_jMax);

      const t_min: number = -af / jMax;
      const t_max: number = Math.min(tf - (2 * aMax - a0) / jMax, -aMin / jMax);

      const roots: number[] = solveMotionTransferQuartic(
        polynom[0],
        polynom[1],
        polynom[2],
        polynom[3],
      );
      for (let t of roots) {
        if (t < t_min || t > t_max) {
          continue;
        }

        // Single Newton step (regarding pd)
        if (t > Number.EPSILON) {
          const h1: number = jMax * t * t + vd;
          const orig: number = (-3 * (a0_p4 +
            af_p4) + 4 * (af_p3 +
            2 * a0_p3) * aMax - 24 * af * aMax * jMax_jMax * t * t -
            12 * a0 * aMax * (af_af -
              2 * jMax * h1) + 6 * a0_a0 * (af_af -
              aMax * aMax -
              2 * jMax * h1) + 6 * af_af *
            (aMax * aMax - 2 * aMax * jMax * tf +
              2 * jMax * h1) - 12 * jMax * (aMax * aMax * h1 + jMax * h1 * h1 + 2 *
            aMax * jMax * (pd + jMax * t * t * (t -
              tf) -
              tf * vf))) / (24 *
              aMax *
              jMax_jMax);
          const deriv: number = -t * (a0_a0 - af_af + 2 * aMax * (ad -
            jMax * tf) + aMax * aMax + 3 * aMax * jMax * t + 2 *
            jMax * h1) / aMax;

          t -= orig / deriv;
        }

        const h1: number = ((a0_a0 -
          af_af) / 2 +
          jMax * (jMax * t * t +
          vd)) /
          aMax;

        times[0] = (-a0 + aMax) / jMax;
        times[1] = (h1 - aMax) / jMax;
        times[2] = aMax / jMax;
        times[3] = tf - (h1 + ad + aMax) / jMax - 2 * t;
        times[4] = t;
        times[5] = 0;
        times[6] = af / jMax + t;

        if (check("UDDU", "ACC0_VEL", jMax, vMax, vMin, aMax, aMin)) {
          return true;
        }
      }
    }

    // Profile UDUD
    {
      const polynom: number[] = new Array<number>(4);
      polynom[0] = (-2 * aMax) / jMax;
      polynom[1] =
        -(a0_a0 + af_af - 2 * (a0 +
        af) * aMax +
        aMax * aMax +
        2 * jMax * (vd -
        aMax * tf)) / jMax_jMax;
      polynom[2] = 0;
      polynom[3] = (3 * (a0_p4 +
        af_p4) - 4 * (af_p3 +
        2 * a0_p3) * aMax + 6 * a0_a0 * (af_af + aMax * aMax + 2 * jMax *
        vd) - 12 * a0 * aMax * (af_af +
          2 * jMax * vd) + 6 * af_af * (aMax * aMax - 2 * aMax * jMax * tf +
          2 * jMax * vd) -
        ph1) / (12 * jMax_jMax * jMax_jMax);

      const t_min: number = af / jMax;
      const t_max: number = Math.min(tf - aMax / jMax, aMax / jMax);

      const roots: number[] = solveMotionTransferQuartic(
        polynom[0],
        polynom[1],
        polynom[2],
        polynom[3],
      );
      for (let t of roots) {
        if (t < t_min || t > t_max) {
          continue;
        }

        // Single Newton step (regarding pd)
        {
          const h1: number = jMax * t * t - vd;
          const orig: number = -(3 * (a0_p4 +
            af_p4) - 4 * (2 * a0_p3 +
            af_p3) * aMax + 24 * af * aMax * jMax_jMax * t * t -
            12 * a0 * aMax * (af_af -
              2 * jMax * h1) + 6 * a0_a0 * (af_af + aMax * aMax -
              2 * jMax * h1) + 6 * af_af *
            (aMax * aMax -
              2 * jMax * (tf * aMax +
              h1)) + 12 * jMax * (-aMax * aMax * h1 + jMax * h1 * h1 - 2 * aMax *
            jMax * (-pd +
              jMax * t * t * (t -
              tf) +
              tf * vf))) / (24 *
              aMax *
              jMax_jMax);
          const deriv: number = t * (a0_a0 + af_af - 2 * jMax * h1 - 2 * (a0 +
            af +
            jMax * tf) * aMax + aMax * aMax + 3 *
            aMax * jMax * t) / aMax;

          t -= orig / deriv;
        }

        const h1: number = ((a0_a0 +
          af_af) / 2 +
          jMax * (vd -
          jMax * t * t)) /
          aMax;

        times[0] = (-a0 + aMax) / jMax;
        times[1] = (h1 - aMax) / jMax;
        times[2] = aMax / jMax;
        times[3] = tf - (h1 - a0 - af + aMax) / jMax - 2 * t;
        times[4] = t;
        times[5] = 0;
        times[6] = -(af / jMax) + t;

        if (check("UDUD", "ACC0_VEL", jMax, vMax, vMin, aMax, aMin)) {
          return true;
        }
      }
    }

    return false;
  }

  function cruise(
    vMax: number,
    vMin: number,
    aMax: number,
    aMin: number,
    jMax: number,
  ): boolean {
    const tz_min: number = Math.max(0.0, -a0 / jMax);
    const tz_max: number = Math.min((tf - a0 / jMax) / 2, (aMax - a0) / jMax);

    // Profile UDDU
    if (Math.abs(v0) < Number.EPSILON && Math.abs(a0) < Number.EPSILON && Math.abs(vf) < Number.EPSILON &&
      Math.abs(af) < Number.EPSILON) {
      const polynom: number[] = new Array<number>(4);
      polynom[0] = 1;
      polynom[1] = -tf / 2;
      polynom[2] = 0;
      polynom[3] = pd / (2 * jMax);

      const roots: number[] = solveMotionTransferCubic(
        polynom[0],
        polynom[1],
        polynom[2],
        polynom[3],
      );
      for (let t of roots) {
        if (t > tf / 4) {
          continue;
        }

        // Single Newton step (regarding pd)
        if (t > Number.EPSILON) {
          const orig: number = -pd + jMax * t * t * (tf - 2 * t);
          const deriv: number = 2 * jMax * t * (tf - 3 * t);
          t -= orig / deriv;
        }

        times[0] = t;
        times[1] = 0;
        times[2] = t;
        times[3] = tf - 4 * t;
        times[4] = t;
        times[5] = 0;
        times[6] = t;

        if (check("UDDU", "VEL", jMax, vMax, vMin, aMax, aMin)) {
          return true;
        }
      }

    } else {
      const p1: number = af_af -
        2 * jMax * (-2 * af * tf +
        jMax * tf_tf +
        3 * vd);
      const ph1: number = af_p3 - 3 * jMax_jMax * g1 - 3 * af * jMax * vd;
      const ph2: number = af_p4 + 8 * af_p3 * jMax * tf + 12 * jMax * (3 * jMax * vd_vd - af_af * vd + 2 * af * jMax * (g1 -
        tf * vd) - 2 * jMax_jMax * tf * g1);
      const ph3: number = a0 * (af - jMax * tf);
      const ph4: number = jMax * (-ad + jMax * tf);

      // Find root of 5th order polynom
      const polynom: number[] = new Array<number>(6);
      polynom[0] = 1.0;
      polynom[1] =
        (15 * a0_a0 + af_af + 4 * af * jMax * tf -
        16 * ph3 -
        2 * jMax * (jMax * tf_tf +
        3 * vd)) / (4 *
        ph4);
      polynom[2] = (29 * a0_p3 - 2 * af_p3 - 33 * a0 * ph3 +
        6 * jMax_jMax * g1 +
        6 * af * jMax * vd +
        6 * a0 * p1) / (6 *
        jMax * ph4);
      polynom[3] =
        (61 * a0_p4 - 76 * a0_a0 * ph3 - 16 * a0 * ph1 +
        30 * a0_a0 * p1 +
        ph2) / (24 *
        jMax_jMax *
        ph4);
      polynom[4] = (a0 *
        (7 * a0_p4 - 10 * a0_a0 * ph3 - 4 * a0 * ph1 +
        6 * a0_a0 * p1 +
        ph2)) / (12 * jMax_jMax * jMax *
        ph4);
      polynom[5] = (7 * a0_p6 + af_p6 - 12 * a0_p4 * ph3 + 48 * af_p3 * jMax_jMax * g1 - 8 * a0_p3 * ph1 - 72 * jMax_jMax *
        jMax * (jMax * g1 * g1 +
          vd_vd * vd +
          2 * af * g1 * vd) - 6 * af_p4 * jMax * vd + 36 * af_af * jMax_jMax * vd_vd +
        9 * a0_p4 * p1 + 3 * a0_a0 * ph2) / (144 * jMax_jMax * jMax_jMax * ph4);

      const deriv: number[] = deriveMonicMotionTransferPolynomial(polynom);
      const dderiv: number[] = deriveMotionTransferPolynomial(deriv);

      // Solve 4th order derivative analytically
      const d_extremas: number[] = solveMotionTransferQuartic(
        deriv[1],
        deriv[2],
        deriv[3],
        deriv[4],
      );

      let tz_current = tz_min;

      function checkRoot(t: number): boolean {
        // Single Newton step (regarding pd)
        // Ruckig skips the step where the square root has no real value.
        const radicand: number =
          (a0_a0 +
            af_af) / (2 *
            jMax_jMax) +
            (2 * a0 * t + jMax * t * t -
            vd) / jMax;
        if (radicand >= 0) {
          const h1: number = Math.sqrt(radicand);
          const orig: number = -pd - (2 * a0_p3 + 4 * af_p3 + 24 * a0 * jMax * t * (af +
            jMax * (h1 + t -
            tf)) + 6 * a0_a0 *
            (af +
              jMax * (2 * t -
              tf)) + 6 * (a0_a0 +
              af_af) * jMax * h1 + 12 * af * jMax * (jMax * t * t -
              vd) + 12 *
            jMax_jMax * (jMax * t * t * (h1 + t -
              tf) -
              tf * v0 -
              h1 * vd)) / (12 *
              jMax_jMax);
          const deriv_newton: number = -(a0 +
            jMax * t) *
            (3 * (h1 +
            t) - 2 * tf +
            (a0 +
            2 * af) / jMax);
          if (Math.abs(deriv_newton) > Number.EPSILON) {
            t -= orig / deriv_newton;
          }
        }

        if (t > tf) {
          return false;
        }

        const square: number =
          (a0_a0 +
            af_af) / (2 *
            jMax_jMax) +
            (t * (2 * a0 +
            jMax * t) -
            vd) / jMax;
        if (square < 0) return false;
        const h1: number = Math.sqrt(square);

        times[0] = t;
        times[1] = 0;
        times[2] = t + a0 / jMax;
        times[3] = tf - 2 * (t + h1) - (a0 + af) / jMax;
        times[4] = h1;
        times[5] = 0;
        times[6] = h1 + af / jMax;

        return check("UDDU", "VEL", jMax, vMax, vMin, aMax, aMin);
      }

      for (let tz of d_extremas) {
        if (tz >= tz_max) {
          continue;
        }

        const orig: number = evaluateMotionTransferPolynomial(deriv, tz);
        if (Math.abs(orig) > MOTION_TRANSFER_ROOT_TOLERANCE) {
          tz -= orig / evaluateMotionTransferPolynomial(dderiv, tz);
        }

        const val_new: number = evaluateMotionTransferPolynomial(polynom, tz);
        if (
          Math.abs(val_new) <
          64 * Math.abs(evaluateMotionTransferPolynomial(dderiv, tz)) * MOTION_TRANSFER_ROOT_TOLERANCE
        ) {
          if (checkRoot(tz)) {
            return true;
          }
        } else if (
          evaluateMotionTransferPolynomial(polynom, tz_current) * val_new <
          0
        ) {
          if (checkRoot(
            refineBracketedMotionTransferRoot(polynom, tz_current, tz),
          )) {
            return true;
          }
        }
        tz_current = tz;
      }
      const val_max: number = evaluateMotionTransferPolynomial(polynom, tz_max);
      if (evaluateMotionTransferPolynomial(polynom, tz_current) * val_max < 0) {
        if (checkRoot(
          refineBracketedMotionTransferRoot(polynom, tz_current, tz_max),
        )) {
          return true;
        }
      } else if (Math.abs(val_max) < 8 * Number.EPSILON) {
        if (checkRoot(tz_max)) {
          return true;
        }
      }
    }

    // Profile UDUD
    {
      const ph1: number = af_af -
        2 * jMax * (2 * af * tf + jMax * tf_tf -
        3 * vd);
      const ph2: number = af_p3 - 3 * jMax_jMax * g1 + 3 * af * jMax * vd;
      const ph3: number = 2 * jMax * tf * g1 + 3 * vd_vd;
      const ph4: number = af_p4 - 8 * af_p3 * jMax * tf + 12 * jMax * (jMax * ph3 + af_af * vd + 2 * af * jMax * (g1 - tf *
        vd));
      const ph5: number = af + jMax * tf;

      // Find root of 6th order polynom
      const polynom: number[] = new Array<number>(7);
      polynom[0] = 1.0;
      polynom[1] = (5 * a0 - ph5) / jMax;
      polynom[2] = (39 * a0_a0 - ph1 - 16 * a0 * ph5) / (4 * jMax_jMax);
      polynom[3] =
        (55 * a0_p3 - 33 * a0_a0 * ph5 - 6 * a0 * ph1 +
        2 * ph2) / (6 *
        jMax_jMax *
        jMax);
      polynom[4] =
        (101 * a0_p4 + ph4 - 76 * a0_p3 * ph5 - 30 * a0_a0 * ph1 +
        16 * a0 * ph2) / (24 *
        jMax_jMax *
        jMax_jMax);
      polynom[5] = (a0 *
        (11 * a0_p4 + ph4 - 10 * a0_p3 * ph5 - 6 * a0_a0 * ph1 +
        4 * a0 * ph2)) / (12 * jMax_jMax *
        jMax_jMax * jMax);
      polynom[6] = (11 * a0_p6 - af_p6 - 12 * a0_p5 * ph5 - 48 * af_p3 * jMax_jMax * g1 - 9 * a0_p4 * ph1 + 72 * jMax_jMax *
        jMax * (jMax * g1 * g1 -
          vd_vd * vd -
          2 * af * g1 * vd) - 6 * af_p4 * jMax * vd - 36 * af_af * jMax_jMax * vd_vd +
        8 * a0_p3 * ph2 + 3 * a0_a0 * ph4) / (144 *
          jMax_jMax *
          jMax_jMax *
          jMax_jMax);

      const deriv: number[] = deriveMonicMotionTransferPolynomial(polynom);
      const dderiv: number[] = deriveMonicMotionTransferPolynomial(deriv);

      let dd_tz_current = tz_min;
      const extremaIntervals: Array<readonly [number, number]> = [];

      const dd_extremas: number[] = solveMotionTransferQuartic(
        dderiv[1],
        dderiv[2],
        dderiv[3],
        dderiv[4],
      );
      for (let tz of dd_extremas) {
        if (tz >= tz_max) {
          continue;
        }

        const orig: number = evaluateMotionTransferPolynomial(dderiv, tz);
        if (Math.abs(orig) > MOTION_TRANSFER_ROOT_TOLERANCE) {
          tz -=
            orig / evaluateMotionTransferPolynomial(deriveMotionTransferPolynomial(dderiv), tz);
        }

        if (
          evaluateMotionTransferPolynomial(deriv, dd_tz_current) * evaluateMotionTransferPolynomial(deriv, tz) <
          0
        ) {
          extremaIntervals.push([dd_tz_current, tz]);
        }
        dd_tz_current = tz;
      }
      if (
        evaluateMotionTransferPolynomial(deriv, dd_tz_current) * evaluateMotionTransferPolynomial(deriv, tz_max) <
        0
      ) {
        extremaIntervals.push([dd_tz_current, tz_max]);
      }

      let tz_current = tz_min;

      function checkRoot(t: number): boolean {
        // Double Newton step (regarding pd)
        {
          let h1: number = Math.sqrt(
            (af_af - a0_a0) / (2 * jMax_jMax) - ((2 * a0 + jMax * t) * t - vd) / jMax,
          );
          let orig: number = -pd + (af_p3 - a0_p3 +
            3 * a0_a0 * jMax * (tf -
            2 * t)) / (6 *
            jMax_jMax) + (2 * a0 + jMax *
            t) * t * (tf - t) + (jMax * h1 - af) * h1 * h1 + tf * v0;
          let deriv_newton: number = (a0 +
            jMax * t) * (2 * (af +
            jMax * tf) -
            3 * jMax * (h1 +
            t) -
            a0) /
            jMax;

          t -= orig / deriv_newton;

          h1 =
            Math.sqrt((af_af - a0_a0) / (2 * jMax_jMax) - ((2 * a0 + jMax * t) * t - vd) / jMax);
          orig = -pd + (af_p3 - a0_p3 +
            3 * a0_a0 * jMax * (tf -
            2 * t)) / (6 *
            jMax_jMax) + (2 * a0 +
            jMax * t) * t * (tf -
            t) + (jMax * h1 - af) * h1 * h1 + tf * v0;
          if (Math.abs(orig) > 1e-9) {
            deriv_newton =
              (a0 +
              jMax * t) * (2 * (af +
              jMax * tf) -
              3 * jMax * (h1 +
              t) -
              a0) / jMax;

            t -= orig / deriv_newton;
          }
        }

        const h1: number = Math.sqrt(
          (af_af - a0_a0) / (2 * jMax_jMax) - ((2 * a0 + jMax * t) * t - vd) / jMax,
        );

        times[0] = t;
        times[1] = 0;
        times[2] = t + a0 / jMax;
        times[3] = tf - 2 * (t + h1) + ad / jMax;
        times[4] = h1;
        times[5] = 0;
        times[6] = h1 - af / jMax;

        return check("UDUD", "VEL", jMax, vMax, vMin, aMax, aMin);
      }

      for (const [begin, finish] of extremaIntervals) {
        const tz: number = refineBracketedMotionTransferRoot(
          deriv,
          begin,
          finish,
        );

        if (tz >= tz_max) {
          continue;
        }

        const p_val: number = evaluateMotionTransferPolynomial(polynom, tz);
        if (
          Math.abs(p_val) <
          64 * Math.abs(evaluateMotionTransferPolynomial(dderiv, tz)) * MOTION_TRANSFER_ROOT_TOLERANCE
        ) {
          if (checkRoot(tz)) {
            return true;
          }

        } else if (
          evaluateMotionTransferPolynomial(polynom, tz_current) * p_val <
          0
        ) {
          if (checkRoot(
            refineBracketedMotionTransferRoot(polynom, tz_current, tz),
          )) {
            return true;
          }
        }
        tz_current = tz;
      }
      if (
        evaluateMotionTransferPolynomial(polynom, tz_current) * evaluateMotionTransferPolynomial(polynom, tz_max) <
        0
      ) {
        if (checkRoot(
          refineBracketedMotionTransferRoot(polynom, tz_current, tz_max),
        )) {
          return true;
        }
      }
    }

    return false;
  }

  function bothAccelerationLimits(
    vMax: number,
    vMin: number,
    aMax: number,
    aMin: number,
    jMax: number,
  ): boolean {
    if (Math.abs(a0) < Number.EPSILON && Math.abs(af) < Number.EPSILON) {
      const h1: number = 2 * aMin * g1 +
        vd_vd +
        aMax * (2 * pd + aMin * tf_tf -
        2 * tf * vf);
      const h2: number = ((aMax -
        aMin) *
        (-aMin * vd +
        aMax * (aMin * tf -
        vd)));

      const jf: number = h2 / h1;
      times[0] = aMax / jf;
      times[1] = (-2 * aMax * h1 + aMin * aMin * g2) / h2;
      times[2] = times[0];
      times[3] = 0;
      times[4] = -aMin / jf;
      times[5] = tf - (2 * times[0] + times[1] + 2 * times[4]);
      times[6] = times[4];

      return check("UDDU", "ACC0_ACC1", jf, vMax, vMin, aMax, aMin, jMax);
    }

    // UDDU
    {
      const h1: number = Math.sqrt(144 * squareMotionTransferValue((aMax - aMin) * (-aMin * vd + aMax * (aMin * tf - vd)) - af_af * (aMax *
        tf - vd) + 2 * af * aMin * (aMax * tf - vd) + a0_a0 * (aMin * tf + v0 - vf) - 2 * a0 * aMax * (aMin * tf - vd)) +
        48 * ad * (3 * a0_p3 - 3 * af_p3 + 12 * aMax * aMin * (-aMax + aMin) + 4 * af_af * (aMax + 2 * aMin) + a0 * (-3 *
        af_af + 8 * af * (aMin - aMax) + 6 * (aMax * aMax + 2 * aMax * aMin - aMin * aMin)) + 6 * af * (aMax * aMax - 2 *
        aMax * aMin - aMin * aMin) + a0_a0 * (3 * af - 4 * (2 * aMax + aMin))) * (2 * aMin * g1 + vd * vd + aMax * (2 * pd +
        aMin * tf * tf - 2 * tf * vf)));

      const jf: number = -(3 * af_af * aMax * tf - 3 * a0_a0 * aMin * tf - 6 * ad * aMax * aMin * tf + 3 * aMax * aMin *
        (aMin -
          aMax) * tf + 3 * (a0_a0 -
          af_af) * vd + 6 * vd * (af * aMin -
          a0 * aMax) + 3 * (aMax * aMax -
          aMin * aMin) *
        vd + h1 / 4) / (6 *
          (2 * aMin * g1 +
          vd * vd +
          aMax * (2 * pd + aMin * tf_tf -
          2 * tf * vf)));
      times[0] = (aMax - a0) / jf;
      times[1] = (a0_a0 - af_af + 2 * ad * aMin - 2 * (aMax * aMax - 2 * aMax * aMin + aMin * aMin + aMin * jf * tf - jf *
        vd)) / (2 * (aMax - aMin) * jf);
      times[2] = aMax / jf;
      times[3] = 0;
      times[4] = -aMin / jf;
      times[5] = tf - (times[0] + times[1] + times[2] + 2 * times[4] + af / jf);
      times[6] = times[4] + af / jf;

      if (check("UDDU", "ACC0_ACC1", jf, vMax, vMin, aMax, aMin, jMax)) {
        return true;
      }
    }

    return false;
  }

  function finalAcceleration(
    vMax: number,
    vMin: number,
    aMax: number,
    aMin: number,
    jMax: number,
  ): boolean {
    // a3 != 0
    // Case UDDU
    {
      const h0: number = Math.sqrt(jMax_jMax * (a0_p4 + af_p4 - 4 * af_p3 * jMax * tf + 6 * af_af * jMax_jMax * tf_tf - 4 *
        a0_p3 * (af - jMax * tf) + 6 * a0_a0 * (af - jMax * tf) * (af - jMax * tf) + 24 * af * jMax_jMax * g1 - 4 * a0 *
        (af_p3 - 3 * af_af * jMax * tf + 6 * jMax_jMax * (-pd + tf * vf)) - 12 * jMax_jMax * (-vd_vd + jMax * tf * g2)) /
        3) / jMax;
      const h1: number = Math.sqrt(
        (a0_a0 + af_af - 2 * a0 * af - 2 * ad * jMax * tf + 2 * h0) / jMax_jMax + tf_tf,
      );

      times[0] =
        -(a0_a0 + af_af + 2 * a0 * (jMax * tf -
        af) - 2 * jMax * vd +
        h0) / (2 *
        jMax *
        (-ad +
        jMax * tf));
      times[1] = 0;
      times[2] = (tf - h1) / 2 - ad / (2 * jMax);
      times[3] = 0;
      times[4] = 0;
      times[5] = h1;
      times[6] = tf - (times[0] + times[2] + times[5]);

      if (check("UDDU", "ACC1", jMax, vMax, vMin, aMax, aMin)) {
        return true;
      }
    }

    // Case UDUD
    {
      const h0: number = Math.sqrt(jMax_jMax * (a0_p4 + af_p4 + 4 * (af_p3 - a0_p3) * jMax * tf + 6 * af_af * jMax_jMax *
        tf_tf + 6 * a0_a0 * (af + jMax * tf) * (af + jMax * tf) + 24 * af * jMax_jMax * g1 - 4 * a0 * (a0_a0 * af + af_p3 +
        3 * af_af * jMax * tf + 6 * jMax_jMax * (-pd + tf * vf)) + 12 * jMax_jMax * (vd_vd + jMax * tf * g2)) / 3) / jMax;
      const h1: number = Math.sqrt(
        (a0_a0 + af_af - 2 * a0 * af + 2 * ad * jMax * tf + 2 * h0) / jMax_jMax + tf_tf,
      );

      times[0] = 0;
      times[1] = 0;
      times[2] =
        -(a0_a0 + af_af - 2 * a0 * af +
        2 * jMax * (vd -
        a0 * tf) +
        h0) / (2 *
        jMax *
        (ad +
        jMax * tf));
      times[3] = 0;
      times[4] = ad / (2 * jMax) + (tf - h1) / 2;
      times[5] = h1;
      times[6] = tf - (times[5] + times[4] + times[2]);

      if (check("UDUD", "ACC1", jMax, vMax, vMin, aMax, aMin)) {
        return true;
      }
    }

    // Case UDDU, Solution 2
    {
      const h0a: number = a0_p3 - af_p3 - 3 * a0_a0 * aMin + 3 * aMin * aMin * (a0 +
        jMax * tf) + 3 * af * aMin * (-aMin -
        2 * jMax * tf) - 3 * af_af * (-aMin -
          jMax * tf) - 3 * jMax_jMax * (-2 * pd - aMin * tf_tf +
          2 * tf * vf);
      const h0b: number = a0_a0 + af_af - 2 * (a0 +
        af) * aMin +
        2 * (aMin * aMin -
        jMax * (-aMin * tf +
        vd));
      const h0c: number = a0_p4 + 3 * af_p4 - 4 * (a0_p3 +
        2 * af_p3) * aMin + 6 * a0_a0 * aMin * aMin + 6 * af_af * (aMin *
        aMin - 2 * jMax * vd) + 12 * jMax * (2 * aMin * jMax * g1 - aMin * aMin * vd +
          jMax * vd_vd) + 24 * af * aMin *
        jMax * vd - 4 * a0 * (af_p3 - 3 * af * aMin * (-aMin -
          2 * jMax * tf) + 3 * af_af * (-aMin -
          jMax * tf) + 3 * jMax *
        (-aMin * aMin * tf + jMax * (-2 * pd - aMin * tf_tf + 2 * tf * vf)));
      const h1: number = Math.abs(jMax) / jMax *
        Math.sqrt(4 * h0a * h0a - 6 * h0b * h0c);
      const h2: number = 6 * jMax * h0b;

      times[0] = 0;
      times[1] = 0;
      times[2] = (2 * h0a + h1) / h2;
      times[3] = -(a0_a0 + af_af - 2 * (a0 +
        af) * aMin +
        2 * (aMin * aMin + aMin * jMax * tf -
        jMax * vd)) / (2 * jMax *
        (a0 - aMin - jMax * times[2]));
      times[4] = (a0 - aMin) / jMax - times[2];
      times[5] = tf - (times[2] + times[3] + times[4] + (af - aMin) / jMax);
      times[6] = (af - aMin) / jMax;

      if (check("UDDU", "ACC1", jMax, vMax, vMin, aMax, aMin)) {
        return true;
      }
    }

    // Case UDUD, Solution 1
    {
      const h0a: number = -a0_p3 + af_p3 + 3 * (a0_a0 -
        af_af) * aMax - 3 * ad * aMax * aMax - 6 * af * aMax * jMax * tf +
        3 * af_af * jMax * tf + 3 * jMax * (aMax * aMax * tf +
          jMax * (-2 * pd - aMax * tf_tf +
          2 * tf * vf));
      const h0b: number = a0_a0 - af_af +
        2 * ad * aMax +
        2 * jMax * (aMax * tf -
        vd);
      const h0c: number = a0_p4 + 3 * af_p4 - 4 * (a0_p3 +
        2 * af_p3) * aMax + 6 * a0_a0 * aMax * aMax - 24 * af * aMax *
        jMax * vd + 12 * jMax * (2 * aMax * jMax * g1 +
          jMax * vd_vd +
          aMax * aMax * vd) + 6 * af_af * (aMax * aMax + 2 *
        jMax * vd) - 4 * a0 * (af_p3 + 3 * af * aMax * (aMax -
          2 * jMax * tf) - 3 * af_af * (aMax -
          jMax * tf) + 3 * jMax *
        (aMax * aMax * tf + jMax * (-2 * pd - aMax * tf_tf + 2 * tf * vf)));
      const h1: number = Math.abs(jMax) / jMax *
        Math.sqrt(4 * h0a * h0a - 6 * h0b * h0c);
      const h2: number = 6 * jMax * h0b;

      times[0] = 0;
      times[1] = 0;
      times[2] = -(2 * h0a + h1) / h2;
      times[3] = 2 * h1 / h2;
      times[4] = (aMax - a0) / jMax + times[2];
      times[5] = tf - (times[2] + times[3] + times[4] + (-af + aMax) / jMax);
      times[6] = (-af + aMax) / jMax;

      if (check("UDUD", "ACC1", jMax, vMax, vMin, aMax, aMin)) {
        return true;
      }
    }
    return false;
  }

  function initialAcceleration(
    vMax: number,
    vMin: number,
    aMax: number,
    aMin: number,
    jMax: number,
  ): boolean {
    // UDUD
    {
      const h1: number = Math.sqrt(
        ad_ad / (2 * jMax_jMax) - ad * (aMax - a0) / (jMax_jMax) + (aMax * tf - vd) / jMax,
      );

      times[0] = (aMax - a0) / jMax;
      times[1] = tf - ad / jMax - 2 * h1;
      times[2] = h1;
      times[3] = 0;
      times[4] = (af - aMax) / jMax + h1;
      times[5] = 0;
      times[6] = 0;

      if (check("UDUD", "NONE", jMax, vMax, vMin, aMax, aMin)) {
        return true;
      }
    }

    // UDUD
    {
      const h0a: number = -a0_a0 + af_af - 2 * ad * aMax +
        2 * jMax * (aMax * tf -
        vd);
      const h0b: number = a0_p3 + 2 * af_p3 - 6 * af_af * aMax - 3 * a0_a0 * (af -
        jMax * tf) - 3 * a0 * aMax * (aMax - 2 *
        af + 2 * jMax * tf) - 3 * jMax * (jMax * (-2 * pd +
          aMax * tf_tf +
          2 * tf * v0) +
          aMax * (aMax * tf -
          2 * vd)) + 3 *
        af * (aMax * aMax + 2 * aMax * jMax * tf - 2 * jMax * vd);
      const h0: number = Math.abs(jMax) *
        Math.sqrt(4 * h0b * h0b - 18 * h0a * h0a * h0a);
      const h1: number = 3 * jMax * h0a;

      times[0] = (-a0 + aMax) / jMax;
      times[1] = (-a0_p3 + af_p3 + af_af * (-6 * aMax +
        3 * jMax * tf) + a0_a0 * (-3 * af +
        6 * aMax +
        3 * jMax * tf) + 6 *
        af * (aMax * aMax -
          jMax * vd) + 3 * a0 * (af_af -
          2 * (aMax * aMax +
          jMax * vd)) - 6 * jMax * (aMax * (aMax * tf -
        2 * vd) + jMax * g2)) / h1;
      times[2] = -(ad + h0 / h1) / (2 * jMax) + tf / 2 - times[1] / 2;
      times[3] = h0 / (jMax * h1);
      times[4] = 0;
      times[5] = 0;
      times[6] = tf - (times[0] + times[1] + times[2] + times[3]);

      if (check("UDDU", "NONE", jMax, vMax, vMin, aMax, aMin)) {
        return true;
      }
    }

    // a3 != 0

    // UDDU Solution 1
    {
      const h0a: number = a0_p3 + 2 * af_p3 - 6 * (af_af +
        aMax * aMax) * aMax - 6 * (a0 +
        af) * aMax * jMax * tf + 9 *
        aMax * aMax * (af +
          jMax * tf) + 3 * a0 * aMax * (-2 * af +
          3 * aMax) + 3 * a0_a0 * (af - 2 * aMax +
          jMax * tf) -
        6 * jMax_jMax * g1 + 6 * (af -
          aMax) * jMax * vd - 3 * aMax * jMax_jMax * tf_tf;
      const h0b: number = a0_a0 +
        af_af +
        2 * (aMax * aMax - (a0 +
        af) * aMax +
        jMax * (vd -
        aMax * tf));
      const h1: number = Math.abs(jMax) / jMax *
        Math.sqrt(4 * h0a * h0a - 18 * h0b * h0b * h0b);
      const h2: number = 6 * jMax * h0b;

      times[0] = (-a0 + aMax) / jMax;
      times[1] = ad / jMax - 2 * times[0] - (2 * h0a - h1) / h2 + tf;
      times[2] = -(2 * h0a + h1) / h2;
      times[3] = (2 * h0a - h1) / h2;
      times[4] = tf - (times[0] + times[1] + times[2] + times[3]);
      times[5] = 0;
      times[6] = 0;

      if (check("UDDU", "ACC0", jMax, vMax, vMin, aMax, aMin)) {
        return true;
      }
    }

    return false;
  }

  function withoutLimits(
    vMax: number,
    vMin: number,
    aMax: number,
    aMin: number,
    jMax: number,
  ): boolean {
    if (
      Math.abs(v0) < Number.EPSILON &&
      Math.abs(a0) < Number.EPSILON &&
      Math.abs(af) < Number.EPSILON
    ) {
      const h1: number = Math.sqrt(
        tf_tf * vf_vf + squareMotionTransferValue(4 * pd - tf * vf),
      );
      const jf: number = 4 * (4 * pd - 2 * tf * vf + h1) / tf_p3;

      times[0] = tf / 4;
      times[1] = 0;
      times[2] = 2 * times[0];
      times[3] = 0;
      times[4] = 0;
      times[5] = 0;
      times[6] = times[0];

      if (check("UDDU", "NONE", jf, vMax, vMin, aMax, aMin, jMax)) {
        return true;
      }
    }

    if (Math.abs(a0) < Number.EPSILON && Math.abs(af) < Number.EPSILON) {
      // Solution 1

      // Is that really needed?
      // Profiles with a3 != 0, Solution UDDU
      {
        // First acc, then constant
        {
          const polynom: number[] = new Array<number>(4);
          polynom[0] = -2 * tf;
          polynom[1] = 2 * vd / jMax + tf_tf;
          polynom[2] = 4 * (pd - tf * vf) / jMax;
          polynom[3] = (vd_vd + jMax * tf * g2) / (jMax_jMax);

          const roots: number[] = solveMotionTransferQuartic(
            polynom[0],
            polynom[1],
            polynom[2],
            polynom[3],
          );
          for (let t of roots) {
            if (t > tf / 2 || t > (aMax - a0) / jMax) {
              continue;
            }

            // Single Newton step (regarding pd)
            {
              const h1: number = (jMax * t * (t -
                tf) +
                vd) /
                (jMax *
                (2 * t -
                tf));
              const h2: number = (2 * jMax * t * (t -
                tf) + jMax * tf_tf -
                2 * vd) /
                (jMax *
                (2 * t -
                tf) *
                (2 * t -
                tf));
              const orig: number = (-2 * pd + 2 * tf * v0 + h1 * h1 * jMax * (tf -
                2 * t) + jMax * tf * (2 * h1 * t - t *
                t - (h1 - t) * tf)) / 2;
              const deriv: number = (jMax *
                tf *
                (2 * t -
                tf) *
                (h2 -
                1)) / 2 +
                h1 * jMax * (tf -
                (2 * t -
                tf) * h2 -
                h1);

              t -= orig / deriv;
            }

            times[0] = t;
            times[1] = 0;
            times[2] = (jMax * t * (t - tf) + vd) / (jMax * (2 * t - tf));
            times[3] = tf - 2 * t;
            times[4] = t - times[2];
            times[5] = 0;
            times[6] = 0;

            if (check("UDDU", "NONE", jMax, vMax, vMin, aMax, aMin)) {
              return true;
            }
          }
        }
      }
    }

    // UDUD T 0246
    {
      const h0: number = Math.sqrt(2 * jMax_jMax * (2 * squareMotionTransferValue(a0_p3 - af_p3 - 3 * af_af * jMax * tf + 9 * af * jMax_jMax *
        tf_tf - 3 * a0_a0 * (af + jMax * tf) + 3 * a0 * squareMotionTransferValue(af + jMax * tf) + 3 * jMax_jMax * (8 * pd + jMax * tf_tf *
        tf - 8 * tf * vf)) - 3 * (a0_a0 + af_af - 2 * af * jMax * tf - 2 * a0 * (af + jMax * tf) - jMax * (jMax * tf_tf +
        4 * v0 - 4 * vf)) * (a0_p4 + af_p4 + 4 * af_p3 * jMax * tf + 6 * af_af * jMax_jMax * tf_tf - 3 * jMax_jMax *
        jMax_jMax * tf_tf * tf_tf - 4 * a0_p3 * (af + jMax * tf) + 6 * a0_a0 * squareMotionTransferValue(af + jMax * tf) - 12 * af *
        jMax_jMax * (8 * pd + jMax * tf_tf * tf - 8 * tf * v0) + 48 * jMax_jMax * vd_vd + 48 * jMax_jMax * jMax * tf * g2 -
        4 * a0 * (af_p3 + 3 * af_af * jMax * tf - 9 * af * jMax_jMax * tf_tf - 3 * jMax_jMax * (8 * pd + jMax * tf_tf * tf -
        8 * tf * vf))))) / jMax;
      const h1: number = 12 * jMax * (-a0_a0 - af_af + 2 * af * jMax * tf + 2 * a0 * (af +
        jMax * tf) + jMax * (jMax *
        tf_tf + 4 * v0 - 4 * vf));
      const h2: number = -4 * a0_p3 + 4 * af_p3 + 12 * a0_a0 * af - 12 * a0 * af_af + 48 * jMax_jMax * pd + 12 * (a0_a0 -
        af_af) * jMax * tf - 24 * jMax_jMax * tf * (v0 +
          vf) + 24 * ad * jMax * vd;
      const h3: number = 2 * a0_p3 - 2 * af_p3 - 6 * a0_a0 * af +
        6 * a0 * af_af;

      times[0] = (h3 - 48 * jMax_jMax * (tf * vf -
        pd) - 6 * (a0_a0 +
        af_af) * jMax * tf + 12 * a0 * af * jMax * tf + 6 *
        (a0 + 3 * af + jMax * tf) * tf_tf * jMax_jMax - h0) / h1;
      times[1] = 0;
      times[2] = (h2 + h0) / h1;
      times[3] = 0;
      times[4] = (-h2 + h0) / h1;
      times[5] = 0;
      times[6] = (-h3 + 48 * jMax_jMax * (tf * v0 -
        pd) - 6 * (a0_a0 +
        af_af) * jMax * tf + 12 * a0 * af * jMax * tf + 6 *
        (af + 3 * a0 + jMax * tf) * tf_tf * jMax_jMax - h0) / h1;

      if (check("UDUD", "NONE", jMax, vMax, vMin, aMax, aMin)) {
        return true;
      }
    }

    // Profiles with a3 != 0, Solution UDDU
    {
      // T 0234
      {
        const ph1: number = af + jMax * tf;

        const polynom: number[] = new Array<number>(4);
        polynom[0] = -2 * (ad + jMax * tf) / jMax;
        polynom[1] =
          2 * (a0_a0 + af_af + jMax * (af * tf +
          vd) -
          2 * a0 * ph1) / jMax_jMax + tf_tf;
        polynom[2] = 2 * (a0_p3 - af_p3 - 3 * af_af * jMax * tf + 3 * a0 * ph1 * (ph1 -
          a0) - 6 * jMax_jMax * (-pd + tf *
          vf)) / (3 * jMax_jMax * jMax);
        polynom[3] = (a0_p4 + af_p4 + 4 * af_p3 * jMax * tf - 4 * a0_p3 * ph1 + 6 * a0_a0 * ph1 * ph1 + 24 * jMax_jMax *
          af * g1 - 4 * a0 * (af_p3 +
            3 * af_af * jMax * tf +
            6 * jMax_jMax * (-pd +
            tf * vf)) + 6 * jMax_jMax * af_af *
          tf_tf + 12 * jMax_jMax * (vd_vd +
            jMax * tf * g2)) / (12 *
            jMax_jMax *
            jMax_jMax);

        const t_min: number = ad / jMax;
        const t_max: number = Math.min(
          (aMax - a0) / jMax,
          (ad / jMax + tf) / 2,
        );

        const roots: number[] = solveMotionTransferQuartic(
          polynom[0],
          polynom[1],
          polynom[2],
          polynom[3],
        );
        for (let t of roots) {
          if (t < t_min || t > t_max) {
            continue;
          }

          // Single Newton step (regarding pd)
          {
            const h0: number = jMax * (2 * t - tf) - ad;
            const h1: number = (ad_ad - 2 * af * jMax * t + 2 * a0 * jMax * (t -
              tf) + 2 * jMax * (jMax * t * (t -
              tf) +
              vd)) / (2 * jMax * h0);
            const h2: number = (-ad_ad + 2 * jMax_jMax * (tf_tf +
              t * (t -
              tf)) + (a0 +
              af) * jMax * tf - ad * h0 - 2 *
              jMax * vd) / (h0 * h0);
            const orig: number = (-a0_p3 + af_p3 + 3 * ad_ad * jMax * (h1 -
              t) + 3 * ad * jMax_jMax * (h1 -
              t) * (h1 -
              t) -
              3 * a0 * af * ad + 3 * jMax_jMax * (a0 * tf_tf - 2 * pd + 2 * tf * v0 + h1 * h1 * jMax * (tf -
                2 * t) + jMax *
              tf * (2 * h1 * t - t * t - (h1 - t) * tf))) / (6 * jMax_jMax);
            const deriv: number = (h0 *
              (-ad +
              jMax * tf) *
              (h2 -
              1)) / (2 *
              jMax) + h1 * (-ad + jMax * (tf -
              h1) - h0 *
              h2);

            t -= orig / deriv;
          }

          times[0] = t;
          times[1] = 0;
          times[2] = (ad_ad +
            2 * jMax * (-a0 * tf - ad * t +
            jMax * t * (t -
            tf) +
            vd)) / (2 * jMax * (-ad + jMax * (2 *
            t - tf)));
          times[3] = ad / jMax + tf - 2 * t;
          times[4] = tf - (t + times[2] + times[3]);
          times[5] = 0;
          times[6] = 0;

          if (check("UDDU", "NONE", jMax, vMax, vMin, aMax, aMin)) {
            return true;
          }
        }
      }

      // T 3456
      {
        const h1: number = 3 * jMax * (ad_ad + 2 * jMax * (a0 * tf - vd));
        const h2: number = ad_ad + 2 * jMax * (a0 * tf - vd);
        const h0: number = Math.sqrt(4 * squareMotionTransferValue(2 * (a0_p3 - af_p3) - 6 * a0_a0 * (af - jMax * tf) + 6 * jMax_jMax * g1 +
          3 * a0 * (2 * af_af - 2 * jMax * af * tf + jMax_jMax * tf_tf) + 6 * ad * jMax * vd) - 18 * h2 * h2 * h2) / h1 *
          Math.abs(jMax) / jMax;

        times[0] = 0;
        times[1] = 0;
        times[2] = 0;
        times[3] = (af_p3 - a0_p3 + 3 * (af_af -
          a0_a0) * jMax * tf - 3 * ad * (a0 * af +
          2 * jMax * vd) - 6 * jMax_jMax *
          g2) / h1;
        times[4] = (tf - times[3] - h0) / 2 - ad / (2 * jMax);
        times[5] = h0;
        times[6] = (tf - times[3] + ad / jMax - h0) / 2;

        if (check("UDDU", "NONE", jMax, vMax, vMin, aMax, aMin)) {
          return true;
        }
      }

      // T 2346
      {
        const ph1: number = ad_ad + 2 * (af +
          a0) * jMax * tf -
          jMax * (jMax * tf_tf +
          4 * vd);
        const ph2: number = jMax * tf_tf * g1 -
          vd * (-2 * pd - tf * v0 +
          3 * tf * vf);
        const ph3: number = 5 * af_af - 8 * af * jMax * tf +
          2 * jMax * (2 * jMax * tf_tf -
          vd);
        const ph4: number = jMax_jMax * tf_p4 - 2 * vd_vd +
          8 * jMax * tf * (-pd +
          tf * vf);
        const ph5: number = (5 * af_p4 - 8 * af_p3 * jMax * tf - 12 * af_af * jMax * (jMax * tf_tf +
          vd) + 24 * af *
          jMax_jMax * (-2 * pd +
            jMax * tf_p3 +
            2 * tf * vf) - 6 * jMax_jMax * ph4);
        const ph6: number = -vd_vd + jMax * tf * (-2 * pd + 3 * tf * v0 -
          tf * vf) -
          af * g2;

        const polynom: number[] = new Array<number>(4);
        polynom[0] = -(4 * (a0_p3 -
          af_p3) - 12 * a0_a0 * (af -
          jMax * tf) + 6 * a0 * (2 * af_af - 2 * af * jMax * tf +
          jMax * (jMax * tf_tf -
            2 * vd)) + 6 * af * jMax * (3 * jMax * tf_tf +
            2 * vd) - 6 * jMax_jMax * (-4 * pd + jMax *
          tf_p3 - 2 * tf * v0 + 6 * tf * vf)) / (3 * jMax * ph1);
        polynom[1] = -(-a0_p4 - af_p4 + 4 * a0_p3 * (af -
          jMax * tf) + a0_a0 * (-6 * af_af + 8 * af * jMax * tf - 4 * jMax *
          (jMax * tf_tf -
            vd)) + 2 * af_af * jMax * (jMax * tf_tf +
            2 * vd) - 4 * af * jMax_jMax * (-3 * pd + jMax * tf_p3 +
          2 * tf * v0 + tf * vf) + jMax_jMax * (jMax_jMax * tf_p4 - 8 * vd_vd + 4 * jMax * tf * (-3 * pd + tf * v0 + 2 *
          tf * vf)) + 2 * a0 * (2 * af_p3 - 2 * af_af * jMax * tf + af * jMax * (-3 * jMax * tf_tf -
            4 * vd) + jMax_jMax *
          (-6 * pd + jMax * tf_p3 - 4 * tf * v0 +
            10 * tf * vf))) / (jMax_jMax *
            ph1);
        polynom[2] = -(a0_p5 - af_p5 + af_p4 * jMax * tf - 5 * a0_p4 * (af -
          jMax * tf) + 2 * a0_p3 * ph3 + 4 * af_p3 *
          jMax * (jMax * tf_tf +
            vd) + 12 * jMax_jMax * af * ph6 - 2 * a0_a0 * (5 * af_p3 - 9 * af_af * jMax * tf - 6 * af *
          jMax * vd + 6 * jMax_jMax * (-2 * pd - tf * v0 +
            3 * tf * vf)) - 12 * jMax_jMax * jMax * ph2 + a0 * ph5) / (3 *
          jMax_jMax * jMax * ph1);
        polynom[3] = -(-a0_p6 - af_p6 + 6 * a0_p5 * (af -
          jMax * tf) - 48 * af_p3 * jMax_jMax * g1 + 72 * jMax_jMax * jMax *
          (jMax * g1 * g1 +
            vd_vd * vd +
            2 * af * g1 * vd) - 3 * a0_p4 * ph3 - 36 * af_af * jMax_jMax * vd_vd + 6 * af_p4 *
          jMax * vd + 4 * a0_p3 * (5 * af_p3 - 9 * af_af * jMax * tf - 6 * af * jMax * vd + 6 * jMax_jMax * (-2 * pd - tf *
          v0 + 3 * tf * vf)) - 3 * a0_a0 * ph5 + 6 * a0 * (af_p5 - af_p4 * jMax * tf - 4 * af_p3 * jMax * (jMax * tf_tf +
          vd) + 12 * jMax_jMax * (-af * ph6 +
            jMax * ph2))) / (18 *
            jMax_jMax *
            jMax_jMax *
            ph1);

        const t_max: number = (a0 - aMin) / jMax;

        const roots: number[] = solveMotionTransferQuartic(
          polynom[0],
          polynom[1],
          polynom[2],
          polynom[3],
        );
        for (let t of roots) {
          if (t > t_max) {
            continue;
          }

          // Single Newton step (regarding pd)
          {
            const h1: number = ad_ad / 2 +
              jMax * (af * t + (jMax * t -
              a0) * (t -
              tf) -
              vd);
            const h2: number = -ad + jMax * (tf - 2 * t);
            const h3: number = Math.sqrt(h1);
            const orig: number = (af_p3 - a0_p3 + 3 * af * jMax * t * (af +
              jMax * t) + 3 * a0_a0 * (af +
              jMax * t) - 3 *
              a0 * (af_af +
                2 * af * jMax * t +
                jMax_jMax * (t * t -
                tf_tf)) + 3 * jMax_jMax * (-2 * pd + jMax * t * (t -
              tf) * tf + 2 * tf * v0)) / (6 *
                jMax_jMax) - h3 * h3 * h3 / (jMax *
                Math.abs(jMax)) + ((-ad -
                jMax * t) *
              h1) / (jMax_jMax);
            const deriv: number = (6 * jMax * h2 * h3 / Math.abs(jMax) + 2 * (-ad -
              jMax * tf) * h2 - 2 * (3 * ad_ad + af *
              jMax * (8 * t -
                2 * tf) + 4 * a0 * jMax * (-2 * t +
                tf) + 2 * jMax * (jMax * t * (3 * t -
                2 * tf) -
                vd))) /
              (4 * jMax);

            t -= orig / deriv;
          }

          const h1: number = Math.sqrt(2 * ad_ad + 4 * jMax * (ad * t + a0 * tf + jMax * t * (t - tf) - vd)) /
            Math.abs(jMax);

          // Solution 2 with aPlat
          times[0] = 0;
          times[1] = 0;
          times[2] = t;
          times[3] = tf - 2 * t - ad / jMax - h1;
          times[4] = h1 / 2;
          times[5] = 0;
          times[6] = tf - (t + times[3] + times[4]);

          if (check("UDDU", "NONE", jMax, vMax, vMin, aMax, aMin)) {
            return true;
          }
        }
      }
    }

    // Profiles with a3 != 0, Solution UDUD
    {
      // T 0124
      {
        const ph0: number = -2 * pd - tf * v0 + 3 * tf * vf;
        const ph1: number = -ad + jMax * tf;
        const ph2: number = jMax * tf_tf * g1 - vd * ph0;
        const ph3: number = 5 * af_af +
          2 * jMax * (2 * jMax * tf_tf -
          vd -
          4 * af * tf);
        const ph4: number = jMax_jMax * tf_p4 - 2 * vd_vd +
          8 * jMax * tf * (-pd +
          tf * vf);
        const ph5: number = (5 * af_p4 - 8 * af_p3 * jMax * tf - 12 * af_af * jMax * (jMax * tf_tf +
          vd) + 24 * af *
          jMax_jMax * (-2 * pd +
            jMax * tf_p3 +
            2 * tf * vf) - 6 * jMax_jMax * ph4);
        const ph6: number = -vd_vd +
          jMax * tf * (-2 * pd + 3 * tf * v0 -
          tf * vf);
        const ph7: number = 3 * jMax_jMax * ph1 * ph1;

        const polynom: number[] = new Array<number>(4);
        polynom[0] = (4 * af * tf - 2 * jMax * tf_tf - 4 * vd) / ph1;
        polynom[1] = (-2 * (a0_p4 +
          af_p4) + 8 * af_p3 * jMax * tf + 6 * af_af * jMax_jMax * tf_tf + 8 * a0_p3 * (af -
          jMax * tf) - 12 * a0_a0 * (af -
            jMax * tf) * (af -
            jMax * tf) - 12 * af * jMax_jMax * (-pd + jMax * tf_p3 - 2 *
          tf * v0 + 3 * tf * vf) + 2 * a0 * (4 * af_p3 - 12 * af_af * jMax * tf + 9 * af * jMax_jMax * tf_tf - 3 *
          jMax_jMax * (2 * pd + jMax * tf_p3 -
            2 * tf * vf)) + 3 * jMax_jMax * (jMax_jMax * tf_p4 + 4 * vd_vd - 4 * jMax *
          tf * (pd + tf * v0 - 2 * tf * vf))) / ph7;
        polynom[2] = (-a0_p5 + af_p5 - af_p4 * jMax * tf + 5 * a0_p4 * (af -
          jMax * tf) - 2 * a0_p3 * ph3 - 4 * af_p3 *
          jMax * (jMax * tf_tf +
            vd) + 12 * af_af * jMax_jMax * g2 - 12 * af * jMax_jMax * ph6 + 2 * a0_a0 * (5 * af_p3 -
          9 * af_af * jMax * tf - 6 * af * jMax * vd + 6 * jMax_jMax * ph0) + 12 * jMax_jMax * jMax * ph2 + a0 * (-5 *
          af_p4 + 8 * af_p3 * jMax * tf + 12 * af_af * jMax * (jMax * tf_tf +
            vd) - 24 * af * jMax_jMax * (-2 * pd + jMax *
          tf_p3 + 2 * tf * vf) + 6 * jMax_jMax * ph4)) / (jMax * ph7);
        polynom[3] = -(a0_p6 + af_p6 - 6 * a0_p5 * (af -
          jMax * tf) + 48 * af_p3 * jMax_jMax * g1 - 72 * jMax_jMax * jMax *
          (jMax * g1 * g1 +
            vd_vd * vd +
            2 * af * g1 * vd) + 3 * a0_p4 * ph3 - 6 * af_p4 * jMax * vd + 36 * af_af *
          jMax_jMax * vd_vd - 4 * a0_p3 * (5 * af_p3 - 9 * af_af * jMax * tf - 6 * af * jMax * vd +
            6 * jMax_jMax * ph0) +
          3 * a0_a0 * ph5 - 6 * a0 * (af_p5 - af_p4 * jMax * tf - 4 * af_p3 * jMax * (jMax * tf_tf +
            vd) + 12 * jMax_jMax *
          (af_af * g2 - af * ph6 + jMax * ph2))) / (6 * jMax_jMax * ph7);

        const roots: number[] = solveMotionTransferQuartic(
          polynom[0],
          polynom[1],
          polynom[2],
          polynom[3],
        );
        for (const t of roots) {
          if (t > tf || t > (aMax - a0) / jMax) {
            continue;
          }

          const h1: number = Math.sqrt(
            ad_ad / (2 * jMax_jMax) + (a0 * (t + tf) - af * t + jMax * t * tf - vd) / jMax,
          );

          times[0] = t;
          times[1] = tf - ad / jMax - 2 * h1;
          times[2] = h1;
          times[3] = 0;
          times[4] = ad / jMax + h1 - t;
          times[5] = 0;
          times[6] = 0;

          if (check("UDUD", "NONE", jMax, vMax, vMin, aMax, aMin)) {
            return true;
          }
        }
      }
    }

    // 3 step profile (ak. UZD), sometimes missed because of numerical errors T 012
    {
      const h1: number = Math.sqrt(-ad_ad + jMax * (2 * (a0 + af) * tf - 4 * vd + jMax * tf_tf)) /
        Math.abs(jMax);

      times[0] = (tf - h1 + ad / jMax) / 2;
      times[1] = h1;
      times[2] = (tf - h1 - ad / jMax) / 2;
      times[3] = 0;
      times[4] = 0;
      times[5] = 0;
      times[6] = 0;

      if (check("UDDU", "NONE", jMax, vMax, vMin, aMax, aMin)) {
        return true;
      }
    }

    // 3 step profile (ak. UZU), sometimes missed because of numerical errors
    {
      const polynom: number[] = new Array<number>(4);
      polynom[0] = ad_ad;
      polynom[1] = ad_ad * tf;
      polynom[2] =
        (a0_a0 +
        af_af +
        10 * a0 * af) * tf_tf + 24 * (tf * (af * v0 -
        a0 * vf) -
        pd * ad) + 12 * vd_vd;
      polynom[3] =
        -3 * tf * ((a0_a0 +
        af_af +
        2 * a0 * af) * tf_tf - 4 * vd * (a0 +
        af) * tf +
        4 * vd_vd);

      const roots: number[] = solveMotionTransferCubic(
        polynom[0],
        polynom[1],
        polynom[2],
        polynom[3],
      );
      for (const t of roots) {
        if (t > tf) {
          continue;
        }

        const jf: number = ad / (tf - t);

        times[0] = (2 * (vd - a0 * tf) + ad * (t - tf)) / (2 * jf * t);
        times[1] = t;
        times[2] = 0;
        times[3] = 0;
        times[4] = 0;
        times[5] = 0;
        times[6] = tf - (times[0] + times[1]);

        if (check("UDDU", "NONE", jf, vMax, vMin, aMax, aMin, jMax)) {
          return true;
        }
      }
    }

    // 3 step profile (ak. UDU), sometimes missed because of numerical errors
    {
      times[0] =
        (ad_ad / jMax + 2 * (a0 +
        af) * tf -
        jMax * tf_tf -
        4 * vd) / (4 *
        (ad -
        jMax * tf));
      times[1] = 0;
      times[2] = -ad / (2 * jMax) + tf / 2;
      times[3] = 0;
      times[4] = 0;
      times[5] = 0;
      times[6] = tf - (times[0] + times[2]);

      if (check("UDDU", "NONE", jMax, vMax, vMin, aMax, aMin)) {
        return true;
      }
    }

    return false;
  }
  const sign = pd > tf * v0 ? 1 : -1;
  const up = [
    sign * joint.rate,
    -sign * joint.rate,
    sign * joint.acceleration,
    -sign * joint.acceleration,
    sign * joint.jerk,
  ] as const;
  const down = [-up[0], -up[1], -up[2], -up[3], -up[4]] as const;
  for (const families of [
    [
      bothAccelerationsWithCruise,
      cruise,
      initialAccelerationWithCruise,
      finalAccelerationWithCruise,
    ],
    [
      bothAccelerationLimits,
      initialAcceleration,
      finalAcceleration,
      withoutLimits,
    ],
  ]) {
    for (const limits of [up, down]) {
      for (const tryProfile of families) {
        if (tryProfile(...limits)) return candidate;
      }
    }
  }
  return undefined;
}
