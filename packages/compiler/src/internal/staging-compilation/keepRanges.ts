import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import { AutoMovieKinematicsCoordinateTolerance } from "@automovie/kinematics";

import type { ITimed } from "./ITimed";
import { activeAt } from "./activeAt";
import { keepRange } from "./keepRange";

/**
 * Keep each coordinate inside its range between the seconds at which it was solved.
 *
 * Where a relation or a goal reads the coordinate and it leaves its range by more than its
 * tolerance, a rest would break what they ask. So nothing is set there and the check names
 * the second for a solve.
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
          activeAt(staging, schedule.seconds, second).some((statement) => reading.includes(statement));
        const near: number = AutoMovieKinematicsCoordinateTolerance.read({ rig, coordinate, tolerance: staging.staging.tolerance });
        return keepRange(curve, least, most, isRead, near);
      },
    );
    return { ...one, coordinates: kept };
  });
}
