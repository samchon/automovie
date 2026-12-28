import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IEasedStep } from "./IEasedStep";
import { readEasedStep } from "./readEasedStep";

/**
 * The share of its time at which an eased step has done a part of its way, in closed form.
 *
 * The first and the last piece are one cube each. Around its fastest place the middle one goes on by
 * `v d - j d³ / 6`, and with `d = sqrt(8 v / j) sin(a)` that is a multiple of `sin(3 a)`.
 *
 * @param done Part of the way, 0 to 1. One outside of it is reached at the nearer end.
 */
export function stepShare(step: IEasedStep, done: number): number {
  if (done <= 0) return 0;
  if (done >= 1) return 1;
  const { bends, thirds } = step;
  if (done <= readEasedStep(step, bends[0])[0])
    return AutoMovieGeometryMath.pow((6 * done) / thirds[0], 1 / 3);
  if (done >= readEasedStep(step, bends[1])[0])
    return 1 - AutoMovieGeometryMath.pow((6 * (1 - done)) / thirds[2], 1 / 3);
  // It is fastest where its acceleration, which falls from the first bend on, comes to 0.
  const peak: number = bends[0] - (thirds[0] * bends[0]) / thirds[1];
  const [middle, speed] = readEasedStep(step, peak);
  const size: number = Math.sqrt((-8 * speed) / thirds[1]);
  const sine: number = (3 * (done - middle)) / (speed * size);
  return peak + size * AutoMovieGeometryMath.sin(AutoMovieGeometryMath.asin(sine) / 3);
}
