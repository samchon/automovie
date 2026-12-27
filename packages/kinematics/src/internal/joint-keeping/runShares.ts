import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { AutoMovieKinematicsCoordinateTolerance } from "../../services/AutoMovieKinematicsCoordinateTolerance";
import { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import { AutoMovieKinematicsRigAsking } from "../../services/AutoMovieKinematicsRigAsking";
import type { IRateRun } from "./IRateRun";

/**
 * Divide a rate among the coordinates that run at it together.
 *
 * Stated shares divide it. Without them each coordinate has the part of the way that the rig gives
 * it: the way to the farthest place of the run, from the values at rest, is divided as the value there
 * is. These parts stay the same over the run, so every coordinate runs as evenly as the whole does.
 * The place at which the run sets off is not known before the poses are, and it changes none of them.
 */
export function runShares(
  staging: IAutoMovieResolvedStaging,
  { body, coordinates, shares }: IAutoMovieResolvedCoordinateUse,
  { rate, interval, ramp }: Pick<IRateRun, "rate" | "interval" | "ramp">,
): readonly number[] {
  if (coordinates.length === 1) return [1];
  if (shares !== null) return Array.from(shares);
  const { rig }: { readonly rig: IAutoMovieResolvedRig } = staging.bodies[body]!;
  const covered: IAutoMovieStagedCurve = AutoMovieKinematicsPathTiming.integrate(
    {
      rate,
      interval,
      ramp,
      value: 0,
      speed: 0,
      tolerance: AutoMovieKinematicsCoordinateTolerance.read({
        rig,
        coordinate: coordinates[0]!,
        tolerance: staging.staging.tolerance,
      }),
    },
  );
  let farthest: number = 0;
  for (let i = 0; i + 1 < covered.times.length; ++i) {
    const { least, greatest, leastAt, greatestAt } = AutoMovieGeometryCubicPieceOperations.cubicRange(
      covered.coefficients,
      4 * i,
      0,
      covered.times[i + 1]! - covered.times[i]!,
    );
    const far = -least > greatest || (-least === greatest && leastAt < greatestAt)
      ? least
      : greatest;
    if (Math.abs(far) > Math.abs(farthest)) farthest = far;
  }
  if (farthest === 0)
    return Array.from(coordinates, () => 1 / coordinates.length);
  const rest: number = coordinates.reduce(
    (sum, coordinate) => sum + rig.coordinates[coordinate]!.rest,
    0,
  );
  const [before, behind] = [rest, rest + farthest].map((total) =>
    AutoMovieKinematicsRigAsking.divide({
      rig,
      use: { coordinates, shares },
      total,
    }),
  );
  return behind!.map((one, part) => (one - before![part]!) / farthest);
}
