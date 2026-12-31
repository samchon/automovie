import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMovieKinematicsKeyPassing } from "../../services/AutoMovieKinematicsKeyPassing";
import { fastJerkCourse } from "../path-timing/fastJerkCourse";
import { jerkRamp } from "../path-timing/jerkRamp";
import { jerkReach } from "../path-timing/jerkReach";

/**
 * Find the rates at which the fastest movement through all keys passes each of them.
 *
 * One sweep forward keeps what the gain of speed can reach (in closed form via {@link jerkReach}),
 * and one back what the braking can still take away. With seconds each rate is first lowered by
 * the share of the way that has more time to spare. Where a way beside it cannot be done in its
 * seconds then, the least end rate that lets it is solved directly per adjacent way without
 * invoking full path timing: in closed form without jerk (and with jerk under a speed cap), or
 * by one safeguarded Newton solve in braking duration stopping at the stated time tolerance.
 */
export function passKeys(
  { ways, seconds, stated, speed, acceleration, braking, jerk, tolerance }: AutoMovieKinematicsKeyPassing.IProps,
): readonly number[] {
  const last: number = ways.length;
  const lengths: readonly number[] = ways.map(Math.abs);
  const signs: readonly number[] = ways.map(Math.sign);
  /** Whether the rate at a key follows from the ways beside it. */
  const passes = (key: number): boolean =>
    stated[key] === null &&
    key > 0 &&
    key < last &&
    acceleration !== null &&
    braking !== null &&
    signs[key - 1]! * signs[key]! > 0;
  // Speeds without their direction. One that leads against a way counts there as none.
  const speeds: number[] = stated.map(
    (rate: number | null, key: number): number =>
      passes(key) ? (speed ?? Infinity) : Math.abs(rate ?? 0),
  );
  const along = (key: number, way: number): number =>
    (stated[key] ?? 0) * signs[way]! < 0 ? 0 : speeds[key]!;

  for (let key: number = 1; key < last; ++key)
    if (passes(key))
      speeds[key] = Math.min(
        speeds[key]!,
        jerkReach(along(key - 1, key - 1), lengths[key - 1]!, acceleration!, jerk),
      );
  for (let key: number = last - 1; key > 0; --key)
    if (passes(key))
      speeds[key] = Math.min(
        speeds[key]!,
        jerkReach(along(key + 1, key), lengths[key]!, braking!, jerk),
      );

  if (seconds !== null && acceleration !== null && braking !== null) {
    const cap: number = speed ?? Infinity;
    const greatest: readonly number[] = [...speeds];
    const shares: readonly number[] = ways.map((
      _: number,
      way: number,
    ): number => {
      if (lengths[way] === 0 || !(passes(way) || passes(way + 1))) return 1;
      const least: number | null = leastStraightSeconds(
        lengths[way]!,
        along(way, way),
        along(way + 1, way),
        cap,
        acceleration,
        braking,
        jerk,
        tolerance,
      );
      const budget: number = seconds[way]!;
      return Math.min(1, (least ?? budget) / budget);
    });
    for (let key: number = 1; key < last; ++key)
      if (passes(key))
        speeds[key] = greatest[key]! * Math.min(shares[key - 1]!, shares[key]!);
    for (let key: number = 1; key < last; ++key) {
      if (!passes(key)) continue;
      const current: number = speeds[key]!;
      const most: number = greatest[key]! *
        Math.max(shares[key - 1]!, shares[key]!);
      if (current >= most) continue;
      const prevRate: number = leastEndRate(
        lengths[key - 1]!,
        along(key - 1, key - 1),
        seconds[key - 1]! + tolerance,
        cap,
        acceleration,
        braking,
        jerk,
        current,
        most,
        tolerance,
      );
      // The way behind a key is the same question reversed in time (gain and braking swap).
      const nextRate: number = leastEndRate(
        lengths[key]!,
        along(key + 1, key),
        seconds[key]! + tolerance,
        cap,
        braking,
        acceleration,
        jerk,
        Math.max(current, prevRate),
        most,
        tolerance,
      );
      speeds[key] = Math.min(most, Math.max(current, prevRate, nextRate));
    }
  }
  return speeds.map((one: number, key: number): number =>
    stated[key] ?? (one === 0 ? 0 : signs[key]! * one),
  );
}

/** Minimum time of a 1D straight stretch under constant speed, acceleration, braking and optional jerk limits. */
function leastStraightSeconds(
  length: number,
  start: number,
  end: number,
  cap: number,
  gain: number,
  braking: number,
  jerk: number | null,
  tolerance: number,
): number | null {
  if (length <= 0) return start === end ? 0 : null;
  if (Math.max(start, end) > cap * (1 + 1e-12)) return null;
  if (jerk !== null) {
    const course = fastJerkCourse(
      {
        speed: cap,
        speedTrack: 0,
        gain,
        gainTrack: 0,
        braking,
        brakingTrack: 0,
        jerk,
        jerkTrack: 0,
      },
      { from: 0, to: length, start, end },
      tolerance,
    );
    return course === null ? null : course.seconds;
  }
  if (end > start && end * end - start * start > 2 * gain * length * (1 + 1e-12))
    return null;
  if (start > end && start * start - end * end > 2 * braking * length * (1 + 1e-12))
    return null;
  const denom: number = gain + braking;
  if (denom <= 0) return start > 0 ? length / start : null;
  const peakSq: number =
    (braking * start * start + gain * end * end + 2 * gain * braking * length) / denom;
  const peak: number = Math.sqrt(Math.max(0, peakSq));
  if (peak <= cap) return (peak - start) / gain + (peak - end) / braking;
  const w1: number = (cap * cap - start * start) / (2 * gain);
  const w2: number = (cap * cap - end * end) / (2 * braking);
  return (cap - start) / gain + (cap - end) / braking + Math.max(0, length - w1 - w2) / cap;
}

/**
 * Least end rate `r` in `[floor, most]` such that a stretch of length `length` starting at
 * `start` can finish within `budget` seconds under `(cap, gain, braking, jerk)`.
 */
function leastEndRate(
  length: number,
  start: number,
  budget: number,
  cap: number,
  gain: number,
  braking: number,
  jerk: number | null,
  floor: number,
  most: number,
  tolerance: number,
): number {
  if (length <= 0 || floor >= most) return floor;
  const atFloor: number | null = leastStraightSeconds(
    length,
    start,
    floor,
    cap,
    gain,
    braking,
    jerk,
    tolerance,
  );
  if (atFloor !== null && atFloor <= budget) return floor;

  if (jerk === null) {
    const denom: number = gain + braking;
    if (denom <= 0) return most;
    const rad: number = (2 * (start * budget + 0.5 * gain * budget * budget - length)) / denom;
    if (rad < 0) return most;
    const t2: number = Math.sqrt(rad);
    const peak: number = start + gain * (budget - t2);
    let rate: number;
    if (peak <= cap) {
      rate = start + gain * budget - denom * t2;
    } else {
      const capRad: number =
        2 * braking * (budget * cap - length) -
        (braking / gain) * (cap - start) * (cap - start);
      if (capRad < 0) return most;
      rate = cap - Math.sqrt(capRad);
    }
    const minReach: number = Math.sqrt(Math.max(0, start * start - 2 * braking * length));
    return Math.min(most, Math.max(floor, minReach, rate));
  }

  // With finite jerk: check maximum distance at t2 = 0 and cap transition.
  const rampGain = (tau: number, pull: number): number => {
    if (tau <= 0) return 0;
    const full: number = (2 * pull) / jerk;
    return tau <= full ? 0.25 * jerk * tau * tau : pull * (tau - pull / jerk);
  };
  const rampGainDeriv = (tau: number, pull: number): number => {
    if (tau <= 0) return 0;
    const full: number = (2 * pull) / jerk;
    return tau <= full ? 0.5 * jerk * tau : pull;
  };
  const wayAt = (t2: number): number => {
    const dv1: number = rampGain(budget - t2, gain);
    const dv2: number = rampGain(t2, braking);
    return start * budget + 0.5 * dv1 * (budget + t2) - 0.5 * dv2 * t2;
  };
  const wayDeriv = (t2: number): number => {
    const t1: number = budget - t2;
    const dv1: number = rampGain(t1, gain);
    const d1: number = rampGainDeriv(t1, gain);
    const dv2: number = rampGain(t2, braking);
    const d2: number = rampGainDeriv(t2, braking);
    return 0.5 * (dv1 - d1 * (budget + t2) - dv2 - d2 * t2);
  };

  const toCap: number = cap < Infinity && cap > start
    ? jerkRamp(start, cap, { gain, braking, jerk }).seconds
    : Infinity;
  let rate: number;
  if (toCap < budget) {
    const t2Cap: number = budget - toCap;
    const wCap: number = wayAt(t2Cap);
    if (wCap >= length) {
      // Capped branch: closed form in braking drop d = cap - r.
      const w1: number = 0.5 * (start + cap) * toCap;
      const rhs: number = 2 * (w1 + cap * (budget - toCap) - length);
      if (rhs < 0) return most;
      const dSat: number = (braking * braking) / jerk;
      const rhsCrit: number = (2 * dSat * braking) / jerk;
      const drop: number = rhs <= rhsCrit
        ? AutoMovieGeometryMath.pow(0.5 * rhs * Math.sqrt(jerk), 2 / 3)
        : (2 * braking * rhs) / (dSat + Math.sqrt(dSat * dSat + 4 * braking * rhs));
      rate = cap - drop;
    } else {
      // Uncapped branch with t2 in [t2Cap, budget].
      rate = solveJerkBrakeTime(t2Cap, budget, length, start, gain, braking, tolerance, rampGain, wayAt, wayDeriv, most);
    }
  } else {
    if (wayAt(0) < length) return most;
    rate = solveJerkBrakeTime(0, budget, length, start, gain, braking, tolerance, rampGain, wayAt, wayDeriv, most);
  }
  return Math.min(most, Math.max(floor, rate));
}

function solveJerkBrakeTime(
  loInit: number,
  hiInit: number,
  length: number,
  start: number,
  gain: number,
  braking: number,
  tolerance: number,
  rampGain: (tau: number, pull: number) => number,
  wayAt: (t2: number) => number,
  wayDeriv: (t2: number) => number,
  fallback: number,
): number {
  let lo: number = loInit;
  let hi: number = hiInit;
  if (wayAt(lo) < length) return fallback;
  if (wayAt(hi) >= length) return 0;
  const stop: number = Math.max(hiInit * Number.EPSILON * 16, 0.25 * tolerance);
  let t: number = lo + (hi - lo) / 2;
  while (hi - lo > stop) {
    const diff: number = wayAt(t) - length;
    if (diff === 0) {
      lo = t;
      break;
    }
    if (diff > 0) lo = t;
    else hi = t;
    if (hi - lo <= stop) break;
    const slope: number = wayDeriv(t);
    const mid: number = lo + (hi - lo) / 2;
    if (mid === lo || mid === hi) break;
    const next: number = slope < 0 ? t - diff / slope : mid;
    // Every step discards at least a quarter of the interval.
    const guard: number = (hi - lo) / 4;
    t = next > lo + guard && next < hi - guard ? next : mid;
  }
  // Use lower braking time `lo` so the resulting end rate stays >= the exact least rate.
  return start + rampGain(hiInit - lo, gain) - rampGain(lo, braking);
}
