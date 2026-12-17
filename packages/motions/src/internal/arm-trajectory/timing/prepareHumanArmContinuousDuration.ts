import { AutoMovieCoreMath } from "@automovie/core";

import { humanQuinticSegmentPrepare } from "../../posture-curves/quintic/humanQuinticSegmentPrepare";
import { HUMAN_ARM_COORDINATE_ACCELERATIONS } from "./HUMAN_ARM_COORDINATE_ACCELERATIONS";
import { HUMAN_ARM_COORDINATE_RATES } from "./HUMAN_ARM_COORDINATE_RATES";
import { prepareBoundedHumanArmKnotRates } from "./prepareBoundedHumanArmKnotRates";

/**
 * The least uniform dilation of the displayed quintics under joint rates.
 * Report the start indices of intervals violating a rate or acceleration
 * when the caller can retime the free path between fixed contacts.
 */
export function prepareHumanArmContinuousDuration(
  ...inputs:
    | [path: Parameters<typeof prepareBoundedHumanArmKnotRates>[0]]
    | [path: { times: readonly number[]; phase?: { speed: number; acceleration: number } }, bounded: ReturnType<typeof prepareBoundedHumanArmKnotRates>]
): (
  coordinates: readonly (readonly (readonly number[])[])[],
  exceeded?: (interval: number) => void,
) => number {
  const { times } = inputs[0];
  const phase = inputs.length === 1 ? undefined : inputs[0].phase;
  const bounded = inputs.length === 1
    ? prepareBoundedHumanArmKnotRates(inputs[0])
    : inputs[1];
  const span = times.at(-1)! - times[0]!;
  return (coordinates, exceeded): number => {
    const rates = bounded(coordinates);
    let stretch = 0;
    for (const [arm, knots] of coordinates.entries()) {
      const boundary = (index: number) => ({
        position: knots[index]!,
        velocity: rates.velocities[arm]![index]!,
        acceleration: rates.accelerations[arm]![index]!,
      });
      for (let index = 1; index < knots.length; ++index) {
        const duration = times[index]! - times[index - 1]!;
        const { coefficients } = humanQuinticSegmentPrepare(
          boundary(index - 1),
          boundary(index),
          duration,
        );
        // An earlier interval's peak prunes this one only up to unity
        // when the caller also needs every offending interval.
        let ratio = exceeded === undefined ? stretch : Math.min(1, stretch);
        for (const [axis, values] of coefficients.entries()) {
          const rate = HUMAN_ARM_COORDINATE_RATES[axis]!;
          const acceleration = HUMAN_ARM_COORDINATE_ACCELERATIONS[axis]!;
          if (rate === Infinity && acceleration === Infinity) continue;
          const velocity = derivative(values);
          const change = derivative(velocity);
          const velocityScale = duration * rate;
          const accelerationScale = duration * duration * acceleration;
          if (phase !== undefined) {
            // For a normalized stroke q(s(t)), the acceleration is
            // q''(s) s'² + q'(s) s''. Bound each term on this interval.
            const speed = peak(velocity, 0, change);
            ratio = Math.max(
              ratio,
              phase.speed * speed / velocityScale,
              Math.sqrt((phase.speed ** 2 * peak(change, 0) +
                duration * phase.acceleration * speed) / accelerationScale),
            );
            continue;
          }
          ratio = Math.max(
            ratio,
            peak(velocity, ratio * velocityScale, change) / velocityScale,
            Math.sqrt(peak(change, ratio * ratio * accelerationScale) / accelerationScale),
          );
        }
        if (ratio > 1) exceeded?.(index - 1);
        stretch = Math.max(stretch, ratio);
      }
    }
    return span * stretch;
  };
}

function derivative(coefficients: readonly number[]): number[] {
  return coefficients.slice(1).map((value, index) => (index + 1) * value);
}

/** Return the derivative's peak or zero if it cannot affect the result. */
function peak(
  values: readonly number[],
  bound: number,
  slope?: readonly number[],
): number {
  const a = values[0]!;
  const b = values[1]!;
  const c = values[2]!;
  const d = values[3]!;
  const e = values[4] ?? 0;
  const norm = Math.abs(a) +
    Math.abs(b) +
    Math.abs(c) +
    Math.abs(d) +
    Math.abs(e);
  if (norm === 0) return 0;
  // In the Bernstein basis a derivative stays in the convex hull of
  // its controls. Skip root isolation only if that whole hull cannot
  // increase the dilation already required. For a cubic or quartic
  // cover rounding in the change of basis and Horner evaluation.
  const ends = Math.max(Math.abs(a), Math.abs(a + (b + (c + (d + e)))));
  const inside = values.length === 5
    ? Math.max(
        Math.abs(a + b / 4),
        Math.abs(a + b / 2 + c / 6),
        Math.abs(a + 3 * b / 4 + c / 2 + d / 4),
      )
    : Math.max(Math.abs(a + b / 3), Math.abs(a + 2 * b / 3 + c / 3));
  // Fewer than eight rounded operations each for a control and for
  // Horner. An uncertain comparison falls through to the root solver.
  if (Math.max(inside, ends) + 16 * Number.EPSILON * norm < bound) return 0;
  let result = ends;
  for (
    const at of
    AutoMovieCoreMath.polynomialUnitRoots(slope ?? derivative(values))
  )
    result = Math.max(result, Math.abs(values.reduceRight(
      (out: number, value: number): number => at * out + value, 0,
    )));
  return result;
}
