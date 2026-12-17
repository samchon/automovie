import {
  AutoMovieCoreMotionBallistic,
  type IAutoMovieCoreKernelError,
} from "@automovie/core";
import type {
  IAutoMovieMotionFlightLaunch,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFlightLaunch } from "./IFlightLaunch";
import { flightError } from "./flightError";
import { readFlightVector } from "./readFlightVector";

/** Prepare the incoming centre curve independently of any contact query. */
export function compileFlightLaunch(
  launch: IAutoMovieMotionFlightLaunch,
): IAutoMovieResult<
  IFlightLaunch,
  IAutoMovieCoreKernelError<AutoMovieCoreMotionBallistic.FlightLegRefusal>,
  null
> {
  const errors: IAutoMovieCoreKernelError<AutoMovieCoreMotionBallistic.FlightLegRefusal>[] = [];
  const origin: IAutoMovieVector3 = readFlightVector(
    launch.origin,
    "origin",
    "resolution",
    errors,
  );
  const velocity: IAutoMovieVector3 = readFlightVector(
    launch.velocity,
    "velocity",
    "resolution",
    errors,
  );
  const gravity: IAutoMovieVector3 = readFlightVector(
    launch.gravity,
    "gravity",
    "resolution",
    errors,
  );
  const radius: number = launch.radius;
  if (!(radius > 0 && radius < Infinity))
    errors.push(flightError("extent", "radius", radius, "Give the ball a finite positive radius."));
  const { start, end }: IAutoMovieMotionFlightLaunch["scope"] = launch.scope;
  if (!Number.isFinite(start))
    errors.push(flightError("span", "scope.start", start, "Supply a finite release time."));
  if (!Number.isFinite(end) || (Number.isFinite(start) && end < start))
    errors.push(flightError("span", "scope.end", end, "Supply a finite closing time at or after release."));
  if (errors.length !== 0) return { success: false, value: null, errors };
  const prepared: ReturnType<typeof AutoMovieCoreMotionBallistic.prepareFlight> = AutoMovieCoreMotionBallistic.prepareFlight(
    {
      projectile: { origin, velocity, gravity },
      radius,
      scope: { start, end },
    },
  );
  if (!prepared.success) return prepared;
  return { success: true, value: { ...prepared.value, closing: end } };
}
