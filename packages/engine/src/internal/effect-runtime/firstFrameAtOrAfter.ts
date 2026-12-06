import type { IAutoMovieProductionFrameRate } from "@automovie/interface";

import { AutoMovieEngineProduction } from "../../film/AutoMovieEngineProduction";
import { estimateProductionFilmFrame } from "./estimateProductionFilmFrame";

/**
 * The smallest frame whose exact boundary time is at or after `seconds`, or
 * `null` when no safe-integer frame can represent that boundary.
 *
 * The float product only estimates the frame; the answer is settled by the same
 * boundary comparison the sampler performs, so a product that lands one ulp on
 * the wrong side of an integer cannot move ownership by a frame.
 */
export function firstFrameAtOrAfter(
  time: number,
  frameRate: IAutoMovieProductionFrameRate,
): number | null {
  let frame: number | null = estimateProductionFilmFrame(
    time,
    frameRate,
    Math.ceil,
  );
  if (frame === null) return null;
  while (
    frame > 0 &&
    AutoMovieEngineProduction.productionFrameBoundaryToSeconds({ frame: frame - 1, frameRate }) >= time
  )
    frame -= 1;
  while (AutoMovieEngineProduction.productionFrameBoundaryToSeconds({ frame, frameRate }) < time)
    frame += 1;
  return frame;
}
