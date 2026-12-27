/**
 * Tolerances within which a pose stands in the middle of what it holds.
 *
 * Its rates are those of the middle, so a place beside it by `d` bends the curve to a pose solved `T` seconds away
 * by `6 d / T²`. At a limb of 0.3 m, a tolerance of 5 mm and 1 ms this share leaves about 600 deg/s². One step from
 * a tenth of a tolerance ends far within it.
 */
export const SETTLED: number = 1e-4;
