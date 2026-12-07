import type { IAutoMovieProductionFrameRate } from "@automovie/interface";

import { AutoMovieEngineProduction } from "../../film/AutoMovieEngineProduction";
import { estimateProductionFilmFrame } from "./estimateProductionFilmFrame";

/**
 * The largest frame whose exact boundary time is at or before a nonnegative
 * finite `seconds`, or `null` when no safe-integer frame can own it.
 */
export function lastFrameAtOrBefore(
  time: number,
  frameRate: IAutoMovieProductionFrameRate,
): number | null {
  let frame: number | null = estimateProductionFilmFrame(
    time,
    frameRate,
    Math.floor,
  );
  if (frame === null) return null;
  while (
    frame > 0 &&
    AutoMovieEngineProduction.productionFrameBoundaryToSeconds({ frame, frameRate }) > time
  )
    frame -= 1;
  while (
    AutoMovieEngineProduction.productionFrameBoundaryToSeconds({ frame: frame + 1, frameRate }) <= time
  )
    frame += 1;
  return frame;
}
