import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedLimb,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { closeHumanArmPaceDuration } from "../../posture/internal/closeHumanArmPaceDuration";
import { minimizeHumanBrent } from "../../posture/internal/minimizeHumanBrent";

/*
 * Refuse a limb track whose hand or foot moves faster than a law's own pace.
 *
 * A segment's squared speed is a polynomial of its seconds, of degree 8 for a
 * quintic one: it is read at nine equal shares and its greatest bracket is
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
  const total: number =
    curve.times
      .slice(1)
      .reduce(
        (most: number, _: number, segment: number): number =>
          Math.max(most, fastest(curve, segment)),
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
 * The equal shares a segment's squared speed is read at.
 */
const SHARES: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(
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
): number {
  const length: number = curve.times[segment + 1]! - curve.times[segment]!;
  function squared(share: number): number {
    return [0, 1, 2].reduce((sum: number, axis: number): number => {
      const first: number = (segment * 3 + axis) * (curve.degree + 1);
      const velocity: number = curve.coefficients
        .slice(first, first + curve.degree + 1)
        .reduceRight(
          (rate: number, coefficient: number, power: number): number =>
            power === 0
              ? rate
              : rate * share * length + power * coefficient,
          0,
        );
      return sum + velocity * velocity;
    }, 0);
  }
  const read: readonly number[] = SHARES.map(squared);
  const at: number = read.indexOf(Math.max(...read));
  return Math.sqrt(
    Math.max(
      read[at]!,
      -minimizeHumanBrent(
        (share: number): number => -squared(share),
        SHARES[Math.max(0, at - 1)]!,
        SHARES[Math.min(SHARES.length - 1, at + 1)]!,
        TOLERANCE,
      ).value,
    ),
  );
}
