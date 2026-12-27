/**
 * Tell over how many seconds on each side a corner of a curve is rounded, so that the curve strays
 * by no more than its tolerance.
 *
 * Both sides are parabolas that meet at the corner. With `e` seconds before it and `l` behind it, a
 * change of the rate by `c` moves the corner by `c e l / (2 (e + l))`, and the rate goes from the
 * one to the other without passing either.
 *
 * @reference [simox](https://github.com/Simox/simox): `CircularPathSegment` in `Path.cpp`, a corner rounded as far as its neighbours and the greatest deviation allow.
 *
 * @param change Change of the rate, in units of the tolerance per second.
 * @param early Seconds that are free before the corner.
 * @param late Seconds that are free behind it.
 */
export function roundOfRate(
  change: number,
  tolerance: number,
  early: number,
  late: number,
): IRound {
  const height: number = early > 0 && late > 0
    ? (early * late) / (2 * (early + late))
    : 0;
  const strays: number = height * Math.abs(change);
  const share: number = strays > tolerance ? tolerance / strays : 1;
  return { early: share * early, late: share * late, height: share * height };
}

/** The seconds over which a corner is rounded. */
interface IRound {
  readonly early: number;
  readonly late: number;

  /** Seconds that times the change of the rate give how far the corner moves. */
  readonly height: number;
}
