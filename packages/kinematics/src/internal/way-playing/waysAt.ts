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
  if (ways.length === 0) return [];
  const result: AutoMovieKinematicsStatementMeasuring.IWay[] = [];
  for (let i: number = 0; i < ways.length; ++i) {
    const { way, interval, carried } = ways[i]!;
    if (interval.start > second || second > interval.end) continue;
    const { place, attitude } = carried ?? ways[i]!;
    result.push({
      statement: way.statement,
      ...readFrameCurves(
        place,
        attitude,
        second,
        second === interval.end && (place.terminal || attitude?.terminal)
          ? side
          : sideWithin(interval, second, side),
      ),
    });
  }
  return result;
}
