import { AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieMotionInterval } from "@automovie/interface";

import { multiplyVariation } from "../least-work/multiplyVariation";
import { turnVariation } from "../least-work/turnVariation";
import type { IWindup } from "./IWindup";
import { windProfile } from "./windProfile";

/**
 * Bound the turn that `windRoot` lays on a root for one windup, over a part without a bend of its profiles.
 *
 * Both turns keep their axis. The angle is a cubic of the time there, so the speeds and the accelerations at
 * both ends bound its rates.
 */
export function boundWindup(
  { edge, sign, length, lack, accel }: IWindup,
  { start, end }: IAutoMovieMotionInterval,
): Float64Array {
  const shareAt = (second: number): number => 1 - (sign * (second - edge)) / length;
  const middle: number = shareAt(start + (end - start) / 2);
  if (middle <= 0 || middle > 1) return Float64Array.of(1, 0, 0, 0, 0);
  const [from, to] = [windProfile(shareAt(start)), windProfile(shareAt(end))];
  const { radians } = AutoMovieGeometryMath;
  const lacked: number = radians(AutoMovieGeometryVector3.length(lack));
  const eased: number = radians(AutoMovieGeometryVector3.length(accel));
  const turnOf = (speeds: readonly [number, number], changes: readonly [number, number]): Float64Array => {
    const seconds: number = end - start;
    const third: number = Math.abs(changes[1] - changes[0]) / seconds;
    return turnVariation(Float64Array.of(
      0,
      // A quadratic leaves the greater of its ends by an eighth of its change of change over the squared time.
      Math.max(Math.abs(speeds[0]), Math.abs(speeds[1])) + (third * seconds * seconds) / 8,
      Math.max(Math.abs(changes[0]), Math.abs(changes[1])),
      third,
      0,
    ));
  };
  return multiplyVariation(
    turnOf([lacked * from.speed, lacked * to.speed], [(lacked * from.accel) / length, (lacked * to.accel) / length]),
    turnOf([eased * length * from.easeSpeed, eased * length * to.easeSpeed], [eased * from.easeAccel, eased * to.easeAccel]),
  );
}
