import type { IMotionTransferSolution } from "./IMotionTransferSolution";
import type { MotionTransferControl } from "./MotionTransferControl";
import type { MotionTransferLimits } from "./MotionTransferLimits";
import type { AutoMovieEngineMotionProfile as Profile } from "../../../motion/AutoMovieEngineMotionProfile";

/** Certify a candidate over each polynomial's complete interval and bind it. */
export function buildTransferSolution(
  joint: Profile.ITransferJoint,
  times: readonly number[],
  control: MotionTransferControl,
  limits: MotionTransferLimits,
  jerk: number,
  vMax: number,
  vMin: number,
  aMax: number,
  aMin: number,
  duration?: number,
  setLimits = false,
): IMotionTransferSolution | undefined {
  // As in Ruckig Profile::check, a time from an imaginary root fails >= 0.
  if (times.some((seconds) => !(seconds >= 0))) return undefined;
  const cruise = limits.endsWith("VEL");
  if (cruise && times[3] < Number.EPSILON) return undefined;
  if ((limits === "ACC0" || limits === "ACC0_ACC1") &&
      times[1] < Number.EPSILON) return undefined;
  if ((limits === "ACC1" || limits === "ACC0_ACC1") &&
      times[5] < Number.EPSILON) return undefined;
  if (!(Math.abs(jerk) <= joint.jerk + 1e-12)) return undefined;

  const from = { ...joint.from };
  const to = { ...joint.to };
  const distance = to.value - from.value;
  const jerks = control === "UDDU"
    ? [jerk, 0, -jerk, 0, -jerk, 0, jerk]
    : [jerk, 0, -jerk, 0, jerk, 0, -jerk];
  const knots: Knot[] = [];
  const minRate = Math.min(vMin, vMax) - 1e-12;
  const maxRate = Math.max(vMin, vMax) + 1e-12;
  const minAcceleration = Math.min(aMin, aMax) - 1e-12;
  const maxAcceleration = Math.max(aMin, aMax) + 1e-12;
  let state = { ...from, value: 0 };
  let end = 0;
  let minimum = Math.min(0, distance);
  let maximum = Math.max(0, distance);
  for (const [i, seconds] of times.entries()) {
    const phaseJerk = jerks[i];
    const next = advance(state, phaseJerk, seconds);
    if (seconds > 0) {
      knots.push({ start: end, end: end + seconds, jerk: phaseJerk, state });
      const turning = -state.acceleration / phaseJerk;
      if (turning > 0 && turning < seconds) {
        const rate = advance(state, phaseJerk, turning).rate;
        if (rate < minRate || rate > maxRate) return undefined;
      }
      const discriminant = state.acceleration ** 2 - 2 * phaseJerk * state.rate;
      const root = Math.sqrt(discriminant);
      const extrema = phaseJerk === 0
        ? [-state.rate / state.acceleration]
        : [
            (-state.acceleration - root) / phaseJerk,
            (-state.acceleration + root) / phaseJerk,
          ];
      for (const turning of extrema) {
        if (turning > 0 && turning < seconds) {
          const value = advance(state, phaseJerk, turning).value;
          minimum = Math.min(minimum, value);
          maximum = Math.max(maximum, value);
        }
      }
    }
    let expectedAcceleration: number | undefined;
    if (i === 2 && (cruise || limits === "ACC0_ACC1")) expectedAcceleration = 0;
    if (setLimits && i === 2 && limits === "ACC1") expectedAcceleration = aMin;
    if (setLimits && limits === "ACC0_ACC1") {
      if (i === 0) expectedAcceleration = aMax;
      if (i === 4) expectedAcceleration = aMin;
    }
    if (expectedAcceleration !== undefined) {
      // Remove roundoff at a declared plateau, keeping acceleration continuous.
      if (Math.abs(next.acceleration - expectedAcceleration) > 1e-10)
        return undefined;
      next.acceleration = expectedAcceleration;
    }
    if (next.rate < minRate || next.rate > maxRate ||
        next.acceleration < minAcceleration ||
        next.acceleration > maxAcceleration) return undefined;
    end += seconds;
    state = next;
    minimum = Math.min(minimum, state.value);
    maximum = Math.max(maximum, state.value);
  }
  // The accumulated duration can overflow.
  if (end === Infinity ||
      Math.abs(state.value - distance) > 1e-8 ||
      Math.abs(state.rate - to.rate) > 1e-8 ||
      Math.abs(state.acceleration - to.acceleration) > 1e-10 ||
      (duration !== undefined &&
        Math.abs(end - duration) > 1e-12 * Math.max(1, duration))) return undefined;

  const arrival = duration ?? end;
  return {
    end: arrival,
    minimum: from.value + minimum,
    maximum: from.value + maximum,
    direction: Math.sign(vMax),
    at: (seconds) => {
      if (seconds <= 0) return { ...from };
      if (seconds >= arrival) return { ...to };
      const knot = knots.find((item) => seconds < item.end);
      if (!knot) return { ...to };
      const result = advance(knot.state, knot.jerk, seconds - knot.start);
      result.value += from.value;
      return result;
    },
  };
}

interface Knot {
  start: number;
  end: number;
  jerk: number;
  state: Profile.ITransferState;
}

function advance(
  state: Profile.ITransferState,
  jerk: number,
  seconds: number,
): Profile.ITransferState {
  return {
    value: state.value + seconds *
      (state.rate + seconds * (state.acceleration / 2 + seconds * jerk / 6)),
    rate: state.rate + seconds * (state.acceleration + seconds * jerk / 2),
    acceleration: state.acceleration + seconds * jerk,
  };
}
