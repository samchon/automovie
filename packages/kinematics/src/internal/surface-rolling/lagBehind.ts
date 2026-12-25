import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Find how far what trails is still turned from the way of its lead after a step, radians.
 *
 * Its rear end goes toward the lead alone. While the lead goes straight on by a share `w` of
 * the trail, `tan(a / 2)` falls by `exp(-w)`. The bend of the way over the step comes in
 * evenly, so what trails on a steady curve keeps the angle that belongs to it.
 *
 * @param off How far it is turned from the way at the begin of the step.
 * @param bend How far the way itself turns over the step.
 * @param ways Way of the lead over the step in lengths of the trail, `Infinity` without a trail.
 */
export function lagBehind(off: number, bend: number, ways: number): number {
  const { atan2, cos, exp, sin } = AutoMovieGeometryMath;
  if (ways === Infinity) return 0;
  const left: number = exp(-ways);
  const share: number = ways > SHORT ? (1 - left) / ways : 1 - ways / 2;
  return 2 * atan2(sin(off / 2) * left, cos(off / 2)) - bend * share;
}

/** Way in lengths of the trail below which the series of the share loses nothing to it. */
const SHORT: number = 1e-6;
