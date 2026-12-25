import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPart,
  IAutoMovieStagingOpponentLimit,
} from "@automovie/interface";

import { coordinateTolerance } from "../least-work/coordinateTolerance";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { coordinateValue } from "../motion-measuring/coordinateValue";
import { nameCoordinate } from "../motion-measuring/nameCoordinate";

/** The ends of ranges at which some coordinates stand at a second, within their tolerance. */
export function pressedLimits(
  { motion, staging }: IMeasureContext,
  unknowns: readonly IAutoMovieResolvedPart.IUnknown[],
  second: number,
  side: AutoMovieCompilerSide,
): readonly IAutoMovieStagingOpponentLimit[] {
  return unknowns.flatMap(({ body, coordinates }) => {
    const { id, rig } = staging.bodies[body]!;
    return Array.from(coordinates).flatMap((coordinate) => {
      const { least, most, unit } = rig.coordinates[coordinate]!;
      const value: number = coordinateValue(
        motion,
        motion.bodies[body]!,
        coordinate,
        second,
        side,
      );
      const near: number = coordinateTolerance(
        rig,
        coordinate,
        staging.staging.tolerance,
      );
      const ends: readonly number[] = [
        ...(value <= least + near ? [least] : []),
        ...(value >= most - near ? [most] : []),
      ];
      return ends.map(
        (end): IAutoMovieStagingOpponentLimit => ({
          type: "limit",
          body: id,
          part: nameCoordinate(rig, coordinate),
          field: "range",
          limit: { value: end, unit },
        }),
      );
    });
  });
}
