import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { AutoMovieKinematicsCoordinateTolerance } from "../../services/AutoMovieKinematicsCoordinateTolerance";
import { activeAt } from "../frame-moving/activeAt";
import type { ITimed } from "../leg-solving/ITimed";
import { keepRange } from "./keepRange";

/**
 * Keep each coordinate inside its range between the seconds at which it was solved.
 *
 * What passes the range by no more than the allowance of the coordinate stays, as the check has it.
 * Where a relation or a goal reads a coordinate that goes further, a rest would break what they
 * ask. So nothing is set there and the check names the second for a solve.
 */
export function keepRanges(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
): readonly IAutoMovieResolvedPieces[] {
  const { staging, reads, schedule } = timed;
  return pieces.map((one): IAutoMovieResolvedPieces => {
    const { rig } = staging.bodies[one.body]!;
    const kept: IAutoMovieResolvedPieces["coordinates"] = one.coordinates.map(
      (curve, coordinate): IAutoMovieStagedCurve | null => {
        if (curve === null) return null;
        const { least, most } = rig.coordinates[coordinate]!;
        const reading: Int32Array = reads.bodies[one.body]!.coordinates[coordinate]!;
        const isRead = (second: number): boolean =>
          activeAt(staging, schedule.seconds, second).some((statement) =>
            reading.includes(statement),
          );
        const slack: number = AutoMovieKinematicsCoordinateTolerance.allowance({
          rig,
          coordinate,
          tolerance: staging.staging.tolerance,
        });
        return keepRange(curve, least, most, isRead, slack);
      },
    );
    return { ...one, coordinates: kept };
  });
}
