import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { FIT as CURTSY_DATA_FIT } from "../../curtsy/curtsy-data/FIT";
import { HUMAN_FOOT_SOCKETS } from "../../foot-support/HUMAN_FOOT_SOCKETS";

/**
 * Check corresponding footprint points for rotation and translation errors as
 * well as clearance.
 */
export function prepareFitsFoot(
  entry: readonly IAutoMovieVector3[],
  floor: number,
): (
  points: readonly IAutoMovieVector3[],
  offset: IAutoMovieVector3,
  swinging: boolean,
) => boolean {
  return (
    points: readonly IAutoMovieVector3[],
    offset: IAutoMovieVector3,
    swinging: boolean,
  ): boolean =>
    points.every(
      (point: IAutoMovieVector3, i: number): boolean =>
        point.y >= floor - CURTSY_DATA_FIT &&
        (swinging
          ? point.y > floor
          : i >= HUMAN_FOOT_SOCKETS.length ||
            point.y <= floor + CURTSY_DATA_FIT) &&
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(
            point,
            AutoMovieEngineVector3.add(entry[i]!, offset),
          ),
        ) <= CURTSY_DATA_FIT,
    );
}
