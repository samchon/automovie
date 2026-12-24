import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";
import type { AutoMovieKinematicsApproachLaying, AutoMovieKinematicsEasedStep } from "@automovie/kinematics";

import type { IPasses } from "./IPasses";

/** Tell when a movement to a target has done half of its way, within a tolerance in seconds. */
export function halfwaySecond(
  passes: Pick<IPasses, "shapeStep">,
  { begin, peak, share }: AutoMovieKinematicsApproachLaying.ITime,
  second: number,
  tolerance: number,
): IAutoMovieStagingResult<number> {
  const end: number = share ?? 1;
  const whole: number = (second - begin) / end;
  const shape = (at: number): IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> =>
    passes.shapeStep({ peak, meets: { type: "share", share: at } });
  const met: IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> = shape(end);
  if (!met.success) return met;
  if (whole <= tolerance) return { success: true, value: second };
  const isBefore = (at: number): boolean => {
    const step: IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> = shape(at);
    return step.success && step.value.done < met.value.done / 2;
  };
  return { success: true, value: begin + whole * AutoMovieGeometryMath.bracketedBisection(isBefore, 0, end, tolerance / whole) };
}
