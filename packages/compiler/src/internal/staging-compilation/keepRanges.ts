import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ITimed } from "./ITimed";
import { activeAt } from "./activeAt";
import { keepRange } from "./keepRange";

/**
 * Keep each coordinate inside its range between the seconds at which it was solved.
 *
 * Where a relation or a goal reads the coordinate a rest would break what they ask, so
 * nothing is set there and the check names the second for a solve.
 */
export function keepRanges(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
): readonly IAutoMovieResolvedPieces[] {
  const { staging, reads, schedule } = timed;
  return pieces.map((one): IAutoMovieResolvedPieces => {
    const { coordinates } = staging.bodies[one.body]!.rig;
    const kept: IAutoMovieResolvedPieces["coordinates"] = one.coordinates.map(
      (curve, coordinate): IAutoMovieStagedCurve | null => {
        if (curve === null) return null;
        const { least, most } = coordinates[coordinate]!;
        const reading: Int32Array = reads.bodies[one.body]!.coordinates[coordinate]!;
        const isRead = (second: number): boolean =>
          activeAt(staging, schedule.seconds, second).some((statement) => reading.includes(statement));
        return keepRange(curve, least, most, isRead);
      },
    );
    return { ...one, coordinates: kept };
  });
}
