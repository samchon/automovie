import { AutoMovieCoreCurve } from "../../../geometry/curve/AutoMovieCoreCurve";
import { AutoMovieCoreVector3 } from "../../../math/algebra/AutoMovieCoreVector3";
import type { IMagnusStep } from "./IMagnusStep";
import type { ISpinPlane } from "./ISpinPlane";
import { readStep } from "./readStep";

/** Find the first falling root of the step's sphere-plane clearance. */
export function firstEntry(
  step: IMagnusStep,
  plane: ISpinPlane,
  radius: number,
): number {
  const before: number = AutoMovieCoreVector3.dot(
    AutoMovieCoreVector3.subtract(step.origin, plane.point),
    plane.normal,
  ) - radius;
  const after: number = AutoMovieCoreVector3.dot(
    AutoMovieCoreVector3.subtract(step.terminal.position, plane.point),
    plane.normal,
  ) - radius;
  // Project the four Bézier controls of the position Hermite onto the plane.
  const controls: readonly number[] = [
    before,
    before + (step.width / 3) * AutoMovieCoreVector3.dot(step.velocity, plane.normal),
    after - (step.width / 3) * AutoMovieCoreVector3.dot(step.terminal.velocity, plane.normal),
    after,
  ];
  if (
    controls.every((v: number): boolean => v > 0) ||
    controls.every((v: number): boolean => v < 0)
  )
    return Infinity;
  for (const u of AutoMovieCoreCurve.rootsCubicBernstein64(controls)) {
    const time: number = step.start + step.width * u;
    if (
      time > 1e-12 &&
      AutoMovieCoreVector3.dot(readStep(step, time).velocity, plane.normal) < 0
    )
      return time;
  }
  return Infinity;
}
