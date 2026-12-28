import type { IJerkCourse } from "./IJerkCourse";
import type { IStraightLimits } from "./IStraightLimits";
import type { ITimingStretch } from "./ITimingStretch";
import { SPEED_ROUNDING } from "./SPEED_ROUNDING";
import { jerkCourse } from "./jerkCourse";
import { jerkRamp } from "./jerkRamp";
import { jerkReach } from "./jerkReach";

/**
 * The fastest course under constant limits, or `null` when the stretch is too short to
 * change the speed from the begin to the end.
 *
 * Uses the closed-form jerk reach {@link jerkReach} to tighten the search bracket (which
 * solves symmetric equal-end stretches directly without iteration) and safeguarded Newton
 * with the analytic distance derivative `dW/dv` stopping at the stated time tolerance.
 *
 * @reference [Ruckig](https://github.com/pantor/ruckig): jerk-limited acceleration, cruise, and braking timing profile.
 */
export function fastJerkCourse(
  limits: IStraightLimits,
  stretch: ITimingStretch,
  tolerance: number = 1e-6,
): IJerkCourse | null {
  const { from, to, start, end }: ITimingStretch = stretch;
  const length: number = to - from;
  if (jerkRamp(start, end, limits).way > length * (1 + SPEED_ROUNDING))
    return null;
  const { speed: cap, gain, braking, jerk }: IStraightLimits = limits;
  const greatest: number = Math.max(start, end);
  const reachGainFull: number = jerkReach(start, length, gain, jerk);
  const reachBrakeFull: number = jerkReach(end, length, braking, jerk);
  const highest: number = Math.max(
    greatest,
    Math.min(cap, reachGainFull, reachBrakeFull),
  );
  const full: IJerkCourse = jerkCourse(limits, stretch, highest);
  if (full.way <= length) return full;

  // For equal end speeds and equal gain/braking, both ramps split the length in half exactly.
  const reachGainHalf: number = jerkReach(start, 0.5 * length, gain, jerk);
  if (start === end && gain === braking) {
    const exact: number = Math.min(highest, Math.max(greatest, reachGainHalf));
    return jerkCourse(limits, stretch, exact);
  }
  const reachBrakeHalf: number = jerkReach(end, 0.5 * length, braking, jerk);
  let low: number = Math.min(
    highest,
    Math.max(greatest, Math.min(reachGainHalf, reachBrakeHalf)),
  );
  let high: number = highest;
  // Ensure `low` stays feasible (`way(low) <= length`) despite rounding.
  if (rampWay(start, low, gain, jerk) + rampWay(end, low, braking, jerk) > length)
    low = greatest;

  const dSatGain: number = (gain * gain) / jerk;
  const dSatBrake: number = (braking * braking) / jerk;
  const invSqrtJerk: number = 1 / Math.sqrt(jerk);
  let v: number = 0.5 * (low + high);
  for (let i: number = 0; i < 24; ++i) {
    const w: number =
      rampWay(start, v, gain, jerk) + rampWay(end, v, braking, jerk);
    const diff: number = w - length;
    if (diff === 0) {
      low = v;
      break;
    }
    if (diff <= 0) low = v;
    else high = v;
    const speedScale: number = Math.max(v, greatest, 1e-12);
    // Remaining cruise error |(length - w) / v| <= 0.1 * tolerance guarantees duration error <= tolerance.
    if (diff <= 0 && length - w <= 0.1 * tolerance * speedScale) break;
    if (high - low <= 16 * Number.EPSILON * Math.max(1, high)) break;
    const dw: number =
      rampWayDeriv(start, v, gain, dSatGain, invSqrtJerk) +
      rampWayDeriv(end, v, braking, dSatBrake, invSqrtJerk);
    const next: number = dw > 0 ? v - diff / dw : 0.5 * (low + high);
    if (next > low && next < high) {
      v = next;
    } else {
      const mid: number = 0.5 * (low + high);
      if (mid === low || mid === high) break;
      v = mid;
    }
  }
  return jerkCourse(limits, stretch, low);
}

function rampWay(from: number, to: number, pull: number, jerk: number): number {
  const d: number = to - from;
  if (d <= 0) return 0;
  const reaches: boolean = d * jerk > pull * pull;
  const seconds: number = reaches
    ? d / pull + pull / jerk
    : 2 * Math.sqrt(d / jerk);
  return 0.5 * seconds * (from + to);
}

function rampWayDeriv(
  from: number,
  to: number,
  pull: number,
  dSat: number,
  invSqrtJerk: number,
): number {
  const d: number = to - from;
  if (d <= 0) return 0;
  if (d > dSat) return (from + to + 0.5 * dSat) / pull;
  return (0.5 * (2 * from + 3 * d) * invSqrtJerk) / Math.sqrt(d);
}
