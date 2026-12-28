import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { readFrameCurves } from "../curve-writing/readFrameCurves";
import { sideWithin } from "../schedule-setting/sideWithin";
import type { IPlayedWay } from "./IPlayedWay";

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
          second === interval.end && (place.terminal || attitude?.terminal)
            ? side
            : sideWithin(interval, second, side),
        ),
      };
    });
}
