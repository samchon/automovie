import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanCustodyPaced,
  IAutoMovieMotionHumanMeasureFailure,
} from "@automovie/interface";

/**
 * Equate Pandolf, Givoni and Goldman's loaded and unloaded metabolic rates.
 *
 * Equation (1977), doi:10.1152/jappl.1977.43.4.577, with firm ground's
 * terrain factor of one. Divide both sides by the performer's mass and
 * cancel the unloaded standing term before solving the speed quadratic.
 */
export function measureCustodyPace(
  mass: number,
  { load, speed, grade = 0 }: IAutoMovieMotionHumanCustody.IPace,
): IAutoMovieMotionHumanCustodyPaced | IAutoMovieMotionHumanMeasureFailure {
  if (load < 0) return invalid("load", load, 0, Infinity, "kg");
  if (speed <= 0) return invalid("speed", speed, Number.MIN_VALUE, Infinity, "m/s");
  if (grade < 0 || grade > 25) return invalid("grade", grade, 0, 25, "%");
  if (load === 0) return { success: true, speed, share: 1 };

  const slope: number = 0.35 * grade;
  const unloaded: number = speed * (1.5 * speed + slope);
  const ratio: number = load / mass;
  const moving: number = unloaded / (1 + ratio) - 2 * ratio * ratio;
  if (moving <= 0) {
    const limit: number = AutoMovieEngineMath.bracketedBisection(
      (at: number): boolean => 2 * (1 + at) * at * at < unloaded,
      0,
      Math.sqrt(unloaded / 2),
      Number.EPSILON,
      "lower",
    ) * mass;
    return invalid("load", load, 0, limit, "kg");
  }
  // Rationalizing the positive root avoids cancellation near the load limit.
  const paced: number = (2 * moving) / (slope + Math.sqrt(slope * slope + 6 * moving));
  return { success: true, speed: paced, share: paced / speed };
}

/** Describe an out-of-range pacing input. */
function invalid(
  axis: string,
  value: number,
  minimum: number,
  maximum: number,
  unit: string,
): IAutoMovieMotionHumanMeasureFailure {
  return {
    success: false,
    kind: "parameter",
    axis,
    value,
    feasible: { kind: "range", minimum, maximum, unit },
    reason: `${axis} cannot be ${value} at this walking rate`,
    fix: `give a ${axis} between ${minimum} and ${maximum} ${unit}`,
  };
}
