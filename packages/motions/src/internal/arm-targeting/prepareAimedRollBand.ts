import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Intersect the wrist circle about two fixed material points with a
 * two-link reach shell. The two points keep the forward gaze and origin
 * fixed, as in Drake's gaze and position constraints. Only roll remains.
 *
 * The squared shoulder distance is c + a cos(t) + b sin(t). Three exact
 * wrist positions determine it, even when the gaze axis is oblique.
 * These intervals seed the solve. The displayed pose still has to pass
 * joint, contact, speed and clearance checks on the complete path.
 */
export function prepareAimedRollBand(
  shoulder: IAutoMovieVector3,
  wrist: (degrees: number) => IAutoMovieVector3,
  minimum: number,
  maximum: number,
): readonly (readonly [number, number])[] {
  function squared(angle: number): number {
    const offset = AutoMovieCoreVector3.subtract(wrist(angle), shoulder);
    return AutoMovieCoreVector3.dot(offset, offset);
  }
  const initial = squared(0);
  const centre = (initial + squared(180)) / 2;
  const cosine = initial - centre;
  const sine = squared(90) - centre;
  const radius = Math.hypot(cosine, sine);
  if (centre - radius > maximum ** 2 || centre + radius < minimum ** 2)
    return [];
  if (radius === 0 ||
      (centre + radius <= maximum ** 2 && centre - radius >= minimum ** 2))
    return [[-180, 180]];
  const nearest = Math.atan2(-sine, -cosine) * 180 / Math.PI;
  function boundary(distance: number): number {
    const cosine = (centre - distance ** 2) / radius;
    return Math.acos(Math.min(1, Math.max(-1, cosine))) * 180 / Math.PI;
  }
  const inner = boundary(minimum);
  const outer = boundary(maximum);
  if (inner === 0) return [[nearest - outer, nearest + outer]];
  if (outer === 180) return [[nearest + inner, nearest + 360 - inner]];
  return [
    [nearest - outer, nearest - inner],
    [nearest + inner, nearest + outer],
  ];
}
