import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedLimb,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { closeHumanArmPaceDuration } from "../../internal/arm-trajectory/timing/closeHumanArmPaceDuration";
import { prepareMinimizeHumanBrent } from "../../posture/internal/prepareMinimizeHumanBrent";

/*
 * Refuse a limb track whose hand or foot moves faster than a law's own pace.
 *
 * A segment's squared speed is a polynomial of its seconds, of degree 8 for a
 * quintic one: it is read at nine equal ratios and its greatest bracket is
 * refined (Brent 1973). Scaling time by a factor keeps the path and divides
 * every speed on it by the factor (Hollerbach 1984, "Dynamic scaling of
 * manipulator trajectories", J Dyn Syst Meas Control 106:102), so the greatest
 * speed over the pace is the time the motion needs over the time it has, which
 * the refusal states.
 * Parameter track: The track.
 * Parameter limit: The pace, metres per second.
 */
export function admitHumanLimbSpeed(
  track: IAutoMovieMotionHumanPreparedLimb,
  limit: number,
): void {
  const curve: IAutoMovieMotionHumanPreparedCurve = track.position;
  const minimize: ReturnType<typeof prepareMinimizeHumanBrent> =
    prepareMinimizeHumanBrent(TOLERANCE);
  const total: number =
    curve.times
      .slice(1)
      .reduce(
        (most: number, _: number, segment: number): number =>
          Math.max(most, fastest(curve, segment, minimize)),
        0,
      ) / limit;
  const span: number = curve.times[curve.times.length - 1]! - curve.times[0]!;
  if (total > 1)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "duration",
      value: span,
      feasible: {
        kind: "range",
        minimum: closeHumanArmPaceDuration(span * total),
        maximum: null,
        unit: "s",
      },
      reason: `the path of the ${track.limb.startsWith("left") ? "left" : "right"} arm over the action moves faster than the law's own pace`,
      fix: "give the action more time",
    });
}

/*
 * The equal ratios a segment's squared speed is read at.
 */
const RATIOS: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(
  (i: number): number => i / 8,
);

/*
 * The refinement's tolerance, shares of a segment.
 */
const TOLERANCE: number = 1e-9;

/*
 * A segment's greatest speed, metres per second.
 */
function fastest(
  curve: IAutoMovieMotionHumanPreparedCurve,
  segment: number,
  minimize: ReturnType<typeof prepareMinimizeHumanBrent>,
): number {
  const squared: (u: number) => number = prepareSquared(curve, segment);
  let greatest: number = 0;
  const read: readonly number[] = RATIOS.map(squared);
  read.forEach((value: number, i: number): void => {
    if (value > read[greatest]!) greatest = i;
  });
  return Math.sqrt(
    Math.max(
      read[greatest]!,
      -minimize(
        (u: number): number => -squared(u),
        RATIOS[Math.max(0, greatest - 1)]!,
        RATIOS[Math.min(RATIOS.length - 1, greatest + 1)]!,
      ).value,
    ),
  );
}

/*
 * A segment's squared speed at a ratio of it.
 */
function prepareSquared(
  curve: IAutoMovieMotionHumanPreparedCurve,
  segment: number,
): (u: number) => number {
  const length: number = curve.times[segment + 1]! - curve.times[segment]!;
  const axes: readonly (readonly number[])[] = [0, 1, 2].map(
    (axis: number): readonly number[] => {
      const first: number = (segment * 3 + axis) * (curve.degree + 1);
      return curve.coefficients.slice(first, first + curve.degree + 1);
    },
  );
  return (u: number): number =>
    axes.reduce((sum: number, coefficients: readonly number[]): number => {
      const velocity: number = coefficients.reduceRight(
        (rate: number, coefficient: number, power: number): number =>
          power === 0 ? rate : rate * u * length + power * coefficient,
        0,
      );
      return sum + velocity * velocity;
    }, 0);
}
