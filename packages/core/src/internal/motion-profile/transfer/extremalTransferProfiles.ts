import type { AutoMovieCoreMotionProfile as Profile } from "../../../motion/evaluation/AutoMovieCoreMotionProfile";
import type { IMotionTransferSolution } from "./IMotionTransferSolution";
import type { MotionTransferControl } from "./MotionTransferControl";
import type { MotionTransferLimits } from "./MotionTransferLimits";
import { buildTransferSolution } from "./buildTransferSolution";
import { solveMotionTransferQuartic } from "./roots/solveMotionTransferQuartic";

/** Enumerate feasible extremal third-order position profiles in Ruckig order. */
export function extremalTransferProfiles(
  joint: Profile.ITransferJoint,
): IMotionTransferSolution[] {
  const { from, to } = joint;
  const v0 = from.rate;
  const a0 = from.acceleration;
  const vf = to.rate;
  const af = to.acceleration;
  const pd = to.value - from.value;
  const v0_v0 = v0 * v0;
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
  const profiles: IMotionTransferSolution[] = [];

  function check(
    control: MotionTransferControl,
    limits: MotionTransferLimits,
    jerk: number,
    vMax: number,
    vMin: number,
    aMax: number,
    aMin: number,
    setLimits = false,
  ): boolean {
    candidate = buildTransferSolution(
      joint, times, control, limits, jerk, vMax, vMin, aMax, aMin, undefined, setLimits,
    );
    return candidate !== undefined;
  }

  function addProfile(): void {
    profiles.push(candidate!);
    times.fill(0);
  }

  function velocityLimit(
    vMax: number,
    vMin: number,
    aMax: number,
    aMin: number,
    jMax: number,
  ): void {
    // ACC0_ACC1_VEL
    times[0] = (-a0 + aMax) / jMax;
    times[1] = (a0_a0 / 2 - aMax * aMax - jMax * (v0 - vMax)) / (aMax * jMax);
    times[2] = aMax / jMax;
    times[3] = (3 * (a0_p4 * aMin -
      af_p4 * aMax) + 8 * aMax * aMin * (af_p3 - a0_p3 +
      3 * jMax * (a0 * v0 -
      af * vf)) + 6 *
      a0_a0 * aMin * (aMax * aMax -
        2 * jMax * v0) - 6 * af_af * aMax * (aMin * aMin -
        2 * jMax * vf) - 12 * jMax * (aMax *
      aMin * (aMax * (v0 +
        vMax) -
        aMin * (vf +
        vMax) -
        2 * jMax * pd) + (aMin -
        aMax) * jMax * vMax * vMax + jMax * (aMax *
      vf_vf - aMin * v0_v0))) / (24 * aMax * aMin * jMax_jMax * vMax);
    times[4] = -aMin / jMax;
    times[5] = -(af_af / 2 - aMin * aMin - jMax * (vf - vMax)) / (aMin * jMax);
    times[6] = times[4] + af / jMax;

    if (check("UDDU", "ACC0_ACC1_VEL", jMax, vMax, vMin, aMax, aMin)) {
      addProfile();
      return;
    }

    // ACC1_VEL
    const t_acc0: number = Math.sqrt(
      a0_a0 / (2 * jMax_jMax) + (vMax - v0) / jMax,
    );

    times[0] = t_acc0 - a0 / jMax;
    times[1] = 0;
    times[2] = t_acc0;
    times[3] = -(3 * af_p4 - 8 * aMin * (af_p3 -
      a0_p3) - 24 * aMin * jMax * (a0 * v0 -
      af * vf) + 6 * af_af * (aMin *
      aMin - 2 * jMax * vf) - 12 * jMax * (2 * aMin * jMax * pd + aMin * aMin * (vf +
        vMax) + jMax * (vMax * vMax -
        vf_vf) +
      aMin * t_acc0 * (a0_a0 -
        2 * jMax * (v0 +
        vMax)))) / (24 *
        aMin *
        jMax_jMax *
        vMax);

    if (check("UDDU", "ACC1_VEL", jMax, vMax, vMin, aMax, aMin)) {
      addProfile();
      return;
    }

    // ACC0_VEL
    const t_acc1: number = Math.sqrt(
      af_af / (2 * jMax_jMax) + (vMax - vf) / jMax,
    );

    times[0] = (-a0 + aMax) / jMax;
    times[1] = (a0_a0 / 2 - aMax * aMax - jMax * (v0 - vMax)) / (aMax * jMax);
    times[2] = aMax / jMax;
    times[3] = (3 * a0_p4 + 8 * aMax * (af_p3 -
      a0_p3) + 24 * aMax * jMax * (a0 * v0 -
      af * vf) + 6 * a0_a0 * (aMax * aMax -
      2 * jMax * v0) - 12 * jMax * (-2 * aMax * jMax * pd + aMax * aMax * (v0 +
        vMax) + jMax * (vMax * vMax -
        v0_v0) +
      aMax * t_acc1 * (-af_af +
        2 * (vf +
        vMax) * jMax))) / (24 *
        aMax *
        jMax_jMax *
        vMax);
    times[4] = t_acc1;
    times[5] = 0;
    times[6] = t_acc1 + af / jMax;

    if (check("UDDU", "ACC0_VEL", jMax, vMax, vMin, aMax, aMin)) {
      addProfile();
      return;
    }

    // VEL
    // Solution 3 / 4
    times[0] = t_acc0 - a0 / jMax;
    times[1] = 0;
    times[2] = t_acc0;
    times[3] = (af_p3 -
      a0_p3) / (3 *
      jMax_jMax *
      vMax) + (a0 * v0 - af * vf +
      (af_af * t_acc1 +
      a0_a0 * t_acc0) / 2) /
      (jMax *
        vMax) - (v0 / vMax +
        1.0) * t_acc0 - (vf / vMax +
        1.0) * t_acc1 + pd / vMax;

    if (check("UDDU", "VEL", jMax, vMax, vMin, aMax, aMin)) {
      addProfile();
    }
  }

  function bothAccelerationLimits(
    vMax: number,
    vMin: number,
    aMax: number,
    aMin: number,
    jMax: number,
    firstOnly: boolean,
  ): void {
    let h1: number = (3 * (af_p4 * aMax -
      a0_p4 * aMin) + aMax * aMin * (8 * (a0_p3 -
      af_p3) + 3 * aMax * aMin * (aMax -
      aMin) + 6 * aMin * af_af - 6 * aMax * a0_a0) + 12 * jMax * (aMax * aMin * ((aMax -
        2 * a0) * v0 - (aMin -
        2 * af) *
      vf) + aMin * a0_a0 * v0 - aMax * af_af * vf)) / (3 *
        (aMax -
        aMin) *
        jMax_jMax) + 4 * (aMax * vf_vf - aMin * v0_v0 -
      2 * aMin * aMax * pd) / (aMax - aMin);

    if (h1 >= 0) {
      h1 = Math.sqrt(h1) / 2;
      const h2: number = a0_a0 / (2 *
        aMax *
        jMax) + (aMin -
        2 * aMax) / (2 *
        jMax) -
        v0 / aMax;
      const h3: number = -af_af / (2 *
        aMin *
        jMax) - (aMax -
        2 * aMin) / (2 *
        jMax) +
        vf / aMin;

      // UDDU: Solution 2
      if (h2 > h1 / aMax && h3 > -h1 / aMin) {
        times[0] = (-a0 + aMax) / jMax;
        times[1] = h2 - h1 / aMax;
        times[2] = aMax / jMax;
        times[3] = 0;
        times[4] = -aMin / jMax;
        times[5] = h3 + h1 / aMin;
        times[6] = times[4] + af / jMax;

        if (check("UDDU", "ACC0_ACC1", jMax, vMax, vMin, aMax, aMin, true)) {
          addProfile();
          if (firstOnly) {
            return;
          }
        }
      }

      // UDDU: Solution 1
      if (h2 > -h1 / aMax && h3 > h1 / aMin) {
        times[0] = (-a0 + aMax) / jMax;
        times[1] = h2 + h1 / aMax;
        times[2] = aMax / jMax;
        times[3] = 0;
        times[4] = -aMin / jMax;
        times[5] = h3 - h1 / aMin;
        times[6] = times[4] + af / jMax;

        if (check("UDDU", "ACC0_ACC1", jMax, vMax, vMin, aMax, aMin, true)) {
          addProfile();
        }
      }
    }
  }

  function withoutCruise(
    vMax: number,
    vMin: number,
    aMax: number,
    aMin: number,
    jMax: number,
    firstOnly: boolean,
  ): void {
    // NONE UDDU / UDUD Strategy: t7 == 0 (equals UDDU), this one is in particular prone to numerical issues
    const h2_none: number = (a0_a0 - af_af) / (2 * jMax) + (vf - v0);
    const h2_h2: number = h2_none * h2_none;
    const t_min_none: number = (a0 - af) / jMax;
    const t_max_none: number = (aMax - aMin) / jMax;

    const polynom_none: number[] = new Array<number>(4);
    polynom_none[0] = 0;
    polynom_none[1] = -2 * (a0_a0 + af_af - 2 * jMax * (v0 + vf)) / jMax_jMax;
    polynom_none[2] =
      4 * (a0_p3 - af_p3 +
      3 * jMax * (af * vf -
      a0 * v0)) / (3 *
      jMax *
      jMax_jMax) - 4 * pd / jMax;
    polynom_none[3] = -h2_h2 / jMax_jMax;

    // ACC0
    const h3_acc0: number = (a0_a0 -
      af_af) / (2 *
      aMax *
      jMax) +
      (vf -
      v0) / aMax;
    const t_min_acc0: number = (aMax - af) / jMax;
    const t_max_acc0: number = (aMax - aMin) / jMax;

    const h0_acc0: number = 3 * (af_p4 -
      a0_p4) + 8 * (a0_p3 -
      af_p3) * aMax + 24 * aMax * jMax * (af * vf -
      a0 * v0) - 6 *
      a0_a0 * (aMax * aMax -
        2 * jMax * v0) + 6 * af_af * (aMax * aMax -
        2 * jMax * vf) + 12 * jMax * (jMax * (vf_vf -
      v0_v0 - 2 * aMax * pd) - aMax * aMax * (vf - v0));
    const h2_acc0: number = -af_af + aMax * aMax + 2 * jMax * vf;

    const polynom_acc0: number[] = new Array<number>(4);
    polynom_acc0[0] = -2 * aMax / jMax;
    polynom_acc0[1] = h2_acc0 / jMax_jMax;
    polynom_acc0[2] = 0;
    polynom_acc0[3] = h0_acc0 / (12 * jMax_jMax * jMax_jMax);

    // ACC1
    const h3_acc1: number = -(a0_a0 +
      af_af) / (2 *
      jMax *
      aMin) +
      aMin / jMax +
      (vf -
      v0) / aMin;
    const t_min_acc1: number = (aMin - a0) / jMax;
    const t_max_acc1: number = (aMax - a0) / jMax;

    const h0_acc1: number = (a0_p4 -
      af_p4) / 4 + 2 * (af_p3 -
      a0_p3) * aMin / 3 + (a0_a0 -
      af_af) * aMin * aMin / 2 +
      jMax * (af_af * vf + a0_a0 * v0 + 2 * aMin * (jMax * pd -
        a0 * v0 -
        af * vf) + aMin * aMin * (v0 +
        vf) + jMax *
      (v0_v0 - vf_vf));
    const h2_acc1: number = a0_a0 - a0 * aMin + 2 * jMax * v0;

    const polynom_acc1: number[] = new Array<number>(4);
    polynom_acc1[0] = 2 * (2 * a0 - aMin) / jMax;
    polynom_acc1[1] =
      (5 * a0_a0 +
      aMin * (aMin -
      6 * a0) +
      2 * jMax * v0) / jMax_jMax;
    polynom_acc1[2] = 2 * (a0 - aMin) * h2_acc1 / (jMax_jMax * jMax);
    polynom_acc1[3] = h0_acc1 / (jMax_jMax * jMax_jMax);

    const roots_none: number[] = solveMotionTransferQuartic(
      polynom_none[0],
      polynom_none[1],
      polynom_none[2],
      polynom_none[3],
    );
    const roots_acc0: number[] = solveMotionTransferQuartic(
      polynom_acc0[0],
      polynom_acc0[1],
      polynom_acc0[2],
      polynom_acc0[3],
    );
    const roots_acc1: number[] = solveMotionTransferQuartic(
      polynom_acc1[0],
      polynom_acc1[1],
      polynom_acc1[2],
      polynom_acc1[3],
    );

    for (let t of roots_none) {
      if (t < t_min_none || t > t_max_none) {
        continue;
      }

      // Single Newton-step (regarding pd)
      if (t > Number.EPSILON) {
        const h1: number = jMax * t * t;
        const orig: number = -h2_h2 / (4 *
          jMax *
          t) + h2_none * (af / jMax +
          t) + (4 * a0_p3 + 2 * af_p3 - 6 * a0_a0 *
          (af +
            2 * jMax * t) + 12 * (af -
            a0) * jMax * v0 + 3 * jMax_jMax * (-4 * pd +
            (h1 +
            8 * v0) * t)) / (12 *
          jMax_jMax);
        const deriv: number = h2_none + 2 * v0 - a0_a0 / jMax +
          h2_h2 / (4 *
          h1) +
          (3 *
          h1) / 4;

        t -= orig / deriv;
      }

      const h0: number = h2_none / (2 * jMax * t);
      times[0] = h0 + t / 2 - a0 / jMax;
      times[1] = 0;
      times[2] = t;
      times[3] = 0;
      times[4] = 0;
      times[5] = 0;
      times[6] = -h0 + t / 2 + af / jMax;

      if (check("UDDU", "NONE", jMax, vMax, vMin, aMax, aMin)) {
        addProfile();
        if (firstOnly) {
          return;
        }
      }
    }

    for (let t of roots_acc0) {
      if (t < t_min_acc0 || t > t_max_acc0) {
        continue;
      }

      // Single Newton step (regarding pd)
      if (t > Number.EPSILON) {
        const h1: number = jMax * t;
        const orig: number = h0_acc0 / (12 *
          jMax_jMax *
          t) +
          t * (h2_acc0 +
          h1 * (h1 -
          2 * aMax));
        const deriv: number = 2 * (h2_acc0 + h1 * (2 * h1 - 3 * aMax));

        t -= orig / deriv;
      }

      times[0] = (-a0 + aMax) / jMax;
      times[1] = h3_acc0 - 2 * t + jMax / aMax * t * t;
      times[2] = t;
      times[3] = 0;
      times[4] = 0;
      times[5] = 0;
      times[6] = (af - aMax) / jMax + t;

      if (check("UDDU", "ACC0", jMax, vMax, vMin, aMax, aMin)) {
        addProfile();
        if (firstOnly) {
          return;
        }
      }
    }

    for (let t of roots_acc1) {
      if (t < t_min_acc1 || t > t_max_acc1) {
        continue;
      }

      // Double Newton step (regarding pd)
      if (t > Number.EPSILON) {
        const h5: number = a0_p3 + 2 * jMax * a0 * v0;
        let h1: number = jMax * t;
        let orig: number = -(h0_acc1 / 2 + h1 * (h5 + a0 * (aMin -
          2 * h1) * (aMin -
          h1) + a0_a0 * (5 * h1 / 2 -
          2 * aMin) +
          aMin * aMin * h1 / 2 + jMax * (h1 / 2 -
            aMin) * (h1 * t +
            2 * v0))) / jMax;
        let deriv: number = (aMin -
          a0 -
          h1) *
          (h2_acc1 +
          h1 * (4 * a0 - aMin +
          2 * h1));
        t -= Math.min(orig / deriv, t);

        h1 = jMax * t;
        orig = -(h0_acc1 / 2 + h1 * (h5 + a0 * (aMin -
          2 * h1) * (aMin -
          h1) + a0_a0 * (5 * h1 / 2 -
          2 * aMin) + aMin *
          aMin * h1 / 2 + jMax * (h1 / 2 - aMin) * (h1 * t + 2 * v0))) / jMax;

        if (Math.abs(orig) > 1e-9) {
          deriv = (aMin - a0 - h1) * (h2_acc1 + h1 * (4 * a0 - aMin + 2 * h1));
          t -= orig / deriv;

          h1 = jMax * t;
          orig = -(h0_acc1 / 2 + h1 * (h5 + a0 * (aMin -
            2 * h1) * (aMin -
            h1) + a0_a0 * (5 * h1 / 2 -
            2 * aMin) + aMin *
            aMin * h1 / 2 + jMax * (h1 / 2 - aMin) * (h1 * t + 2 * v0))) / jMax;

          if (Math.abs(orig) > 1e-9) {
            deriv =
              (aMin -
              a0 -
              h1) * (h2_acc1 +
              h1 * (4 * a0 - aMin +
              2 * h1));
            t -= orig / deriv;
          }
        }
      }

      times[0] = t;
      times[1] = 0;
      times[2] = (a0 - aMin) / jMax + t;
      times[3] = 0;
      times[4] = 0;
      times[5] = h3_acc1 - (2 * a0 + jMax * t) * t / aMin;
      times[6] = (af - aMin) / jMax;

      if (check("UDDU", "ACC1", jMax, vMax, vMin, aMax, aMin, true)) {
        addProfile();
        if (firstOnly) {
          return;
        }
      }
    }
  }

  function finalLimitWithCruise(
    vMax: number,
    vMin: number,
    aMax: number,
    aMin: number,
    jMax: number,
  ): void {
    times[0] = 0;
    times[1] = 0;
    times[2] = a0 / jMax;
    times[3] = -(3 * af_p4 - 8 * aMin * (af_p3 -
      a0_p3) - 24 * aMin * jMax * (a0 * v0 -
      af * vf) + 6 * af_af * (aMin *
      aMin - 2 * jMax * vf) - 12 * jMax * (2 * aMin * jMax * pd + aMin * aMin * (vf +
        vMax) + jMax * (vMax * vMax -
        vf_vf) +
      aMin * a0 * (a0_a0 -
        2 * jMax * (v0 +
        vMax)) / jMax)) / (24 *
        aMin *
        jMax_jMax *
        vMax);
    times[4] = -aMin / jMax;
    times[5] = -(af_af / 2 - aMin * aMin + jMax * (vMax - vf)) / (aMin * jMax);
    times[6] = times[4] + af / jMax;

    if (check("UDDU", "ACC1_VEL", jMax, vMax, vMin, aMax, aMin)) {
      addProfile();
    }
  }

  function initialLimitDegeneracy(
    vMax: number,
    vMin: number,
    aMax: number,
    aMin: number,
    jMax: number,
  ): void {
    // Two step
    {
      times[0] = 0;
      times[1] = (af_af - a0_a0 + 2 * jMax * (vf - v0)) / (2 * a0 * jMax);
      times[2] = (a0 - af) / jMax;
      times[3] = 0;
      times[4] = 0;
      times[5] = 0;
      times[6] = 0;

      if (check("UDDU", "ACC0", jMax, vMax, vMin, aMax, aMin)) {
        addProfile();
        return;
      }
    }

    // Three step - Removed pf
    {
      times[0] = (-a0 + aMax) / jMax;
      times[1] =
        (a0_a0 + af_af - 2 * aMax * aMax +
        2 * jMax * (vf -
        v0)) / (2 *
        aMax *
        jMax);
      times[2] = (-af + aMax) / jMax;
      times[3] = 0;
      times[4] = 0;
      times[5] = 0;
      times[6] = 0;

      if (check("UDDU", "ACC0", jMax, vMax, vMin, aMax, aMin)) {
        addProfile();
        return;
      }
    }

    // Three step - Removed aMax
    {
      const h0: number = 3 * (af_af - a0_a0 + 2 * jMax * (v0 + vf));
      const h2: number = a0_p3 + 2 * af_p3 + 6 * jMax_jMax * pd + 6 * (af -
        a0) * jMax * vf -
        3 * a0 * af_af;
      const h1: number = Math.sqrt(2 * (2 * h2 * h2 + h0 * (a0_p4 - 6 * a0_a0 * (af_af + 2 * jMax * vf) + 8 * a0 * (af_p3 +
        3 * jMax_jMax * pd + 3 * af * jMax * vf) - 3 * (af_p4 + 4 * af_af * jMax * vf + 4 * jMax_jMax * (vf_vf -
        v0_v0))))) * Math.abs(jMax) / jMax;
      times[0] = (4 * af_p3 + 2 * a0_p3 - 6 * a0 * af_af +
        12 * jMax_jMax * pd +
        12 * (af -
        a0) * jMax * vf +
        h1) / (2 *
        jMax * h0);
      times[1] = -h1 / (jMax * h0);
      times[2] = (-4 * a0_p3 - 2 * af_p3 + 6 * a0_a0 * af + 12 * jMax_jMax * pd - 12 * (af -
        a0) * jMax * v0 +
        h1) / (2 *
        jMax * h0);
      times[3] = 0;
      times[4] = 0;
      times[5] = 0;
      times[6] = 0;

      if (check("UDDU", "ACC0", jMax, vMax, vMin, aMax, aMin)) {
        addProfile();
        return;
      }
    }

    // Three step - t=(aMax - aMin) / jMax
    {
      const t: number = (aMax - aMin) / jMax;

      times[0] = (-a0 + aMax) / jMax;
      times[1] =
        (a0_a0 -
        af_af) / (2 *
        aMax *
        jMax) + (vf - v0 +
        jMax * t * t) / aMax - 2 * t;
      times[2] = t;
      times[3] = 0;
      times[4] = 0;
      times[5] = 0;
      times[6] = (af - aMin) / jMax;

      if (check("UDDU", "ACC0", jMax, vMax, vMin, aMax, aMin)) {
        addProfile();
        return;
      }
    }
  }

  function cruiseDegeneracy(
    vMax: number,
    vMin: number,
    aMax: number,
    aMin: number,
    jMax: number,
  ): void {
    const h1: number = Math.sqrt(af_af / (2 * jMax_jMax) + (vMax - vf) / jMax);

    // Four step
    {
      // Solution 3 / 4
      times[0] = -a0 / jMax;
      times[1] = 0;
      times[2] = 0;
      times[3] = (af_p3 -
        a0_p3) / (3 *
        jMax_jMax *
        vMax) + (a0 * v0 - af * vf +
        (af_af *
        h1) / 2) / (jMax *
        vMax) - (vf /
        vMax + 1.0) * h1 + pd / vMax;
      times[4] = h1;
      times[5] = 0;
      times[6] = h1 + af / jMax;

      if (check("UDDU", "VEL", jMax, vMax, vMin, aMax, aMin)) {
        addProfile();
        return;
      }
    }

    // Four step
    {
      times[0] = 0;
      times[1] = 0;
      times[2] = a0 / jMax;
      times[3] = (af_p3 -
        a0_p3) / (3 *
        jMax_jMax *
        vMax) + (a0 * v0 - af * vf +
        (af_af * h1 +
        a0_p3 / jMax) / 2) / (jMax *
        vMax) - (v0 / vMax +
          1.0) * a0 / jMax - (vf / vMax +
          1.0) * h1 + pd / vMax;
      times[4] = h1;
      times[5] = 0;
      times[6] = h1 + af / jMax;

      if (check("UDDU", "VEL", jMax, vMax, vMin, aMax, aMin)) {
        addProfile();
        return;
      }
    }
  }

  function unconstrainedDegeneracy(
    vMax: number,
    vMin: number,
    aMax: number,
    aMin: number,
    jMax: number,
  ): void {
    // Two step
    {
      const h0: number = Math.sqrt((a0_a0 + af_af) / 2 + jMax * (vf - v0)) * Math.abs(jMax) /
        jMax;
      times[0] = (h0 - a0) / jMax;
      times[1] = 0;
      times[2] = (h0 - af) / jMax;
      times[3] = 0;
      times[4] = 0;
      times[5] = 0;
      times[6] = 0;

      if (check("UDDU", "NONE", jMax, vMax, vMin, aMax, aMin)) {
        addProfile();
        return;
      }
    }

    // Single step
    {
      times[0] = (af - a0) / jMax;
      times[1] = 0;
      times[2] = 0;
      times[3] = 0;
      times[4] = 0;
      times[5] = 0;
      times[6] = 0;

      if (check("UDDU", "NONE", jMax, vMax, vMin, aMax, aMin)) {
        addProfile();
        return;
      }
    }
  }
  const up = [
    joint.rate,
    -joint.rate,
    joint.acceleration,
    -joint.acceleration,
    joint.jerk,
  ] as const;
  const down = [
    -joint.rate,
    joint.rate,
    -joint.acceleration,
    joint.acceleration,
    -joint.jerk,
  ] as const;
  if (Math.abs(vf) < Number.EPSILON && Math.abs(af) < Number.EPSILON) {
    const directions = pd >= 0 ? [up, down] : [down, up];
    for (const limits of directions) {
      velocityLimit(...limits);
      if (profiles.length) return profiles;
      withoutCruise(...limits, true);
      if (profiles.length) return profiles;
      bothAccelerationLimits(...limits, true);
      if (profiles.length) return profiles;
    }
  } else {
    withoutCruise(...up, false);
    withoutCruise(...down, false);
    bothAccelerationLimits(...up, false);
    bothAccelerationLimits(...down, false);
    velocityLimit(...up);
    velocityLimit(...down);
  }

  if (profiles.length === 0) {
    for (const tryProfile of [
      unconstrainedDegeneracy,
      initialLimitDegeneracy,
      cruiseDegeneracy,
      finalLimitWithCruise,
    ]) {
      tryProfile(...up);
      if (profiles.length) break;
      tryProfile(...down);
      if (profiles.length) break;
    }
  }
  return profiles;
}
