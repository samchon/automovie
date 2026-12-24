import type { AutoMovieCompilerSide } from "@automovie/interface";
import type { AutoMovieKinematicsStatementMeasuring } from "@automovie/kinematics";

import type { IPlayedWay } from "./IPlayedWay";
import { readFrameCurves } from "./readFrameCurves";
import { sideWithin } from "./sideWithin";

/** Read where every way that runs at a second is, with its velocity on one side. */
export function waysAt(
  ways: readonly IPlayedWay[],
  second: number,
  side: AutoMovieCompilerSide,
): readonly AutoMovieKinematicsStatementMeasuring.IWay[] {
  return ways
    .filter(({ interval }) => interval.start <= second && second <= interval.end)
    .map((
      { way, interval, place, attitude },
    ): AutoMovieKinematicsStatementMeasuring.IWay => {
      return {
        statement: way.statement,
        ...readFrameCurves(
          place,
          attitude,
          second,
          sideWithin(interval, second, side),
        ),
      };
    });
}
