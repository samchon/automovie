import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IFrameRates } from "../least-work/IFrameRates";
import { prepareLinkRates } from "../least-work/prepareLinkRates";
import { refuseFrameVariation } from "../least-work/refuseFrameVariation";
import { shiftRates } from "../least-work/shiftRates";
import { viewRates } from "../least-work/viewRates";
import type { IMassPart } from "./IMassPart";
import type { IMassVariation } from "./IMassVariation";

/** What sees the world as it is. */
const WORLD: IFrameRates = {
  place: new Float64Array(5),
  turn: Float64Array.of(1, 0, 0, 0, 0),
};

/**
 * Bound the rates of the centre and the axes of each part of a mass within one piece of every curve.
 *
 * The bounds are those of the frames of the parts in the world, out of one walk along the links.
 */
export function boundMassVariation(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  parts: readonly IMassPart[],
  interval: IAutoMovieMotionInterval,
): IAutoMovieStagingResult<readonly IMassVariation[]> {
  const read = prepareLinkRates(staging, pieces, interval);
  const bounds: IMassVariation[] = [];
  for (const { body, link, at } of parts) {
    const rates: IFrameRates | string = read({ body, link });
    if (typeof rates === "string") return refuseFrameVariation(interval, rates);
    bounds.push(
      viewRates(
        WORLD,
        shiftRates(
          rates,
          Float64Array.of(
            AutoMovieGeometryVector3.length(at.position),
            0,
            0,
            0,
            0,
          ),
        ),
      ),
    );
  }
  return { success: true, value: bounds };
}
