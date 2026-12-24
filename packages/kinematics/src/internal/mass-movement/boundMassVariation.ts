import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsFrameVariation } from "../../services/AutoMovieKinematicsFrameVariation";
import type { IMassPart } from "./IMassPart";
import type { IMassVariation } from "./IMassVariation";

/** Bound the rates of the centre and the axes of each part of a mass within one piece of every curve. */
export function boundMassVariation(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  parts: readonly IMassPart[],
  interval: IAutoMovieMotionInterval,
): IAutoMovieStagingResult<readonly IMassVariation[]> {
  const bounds: IMassVariation[] = [];
  for (const { body, link, at } of parts) {
    const found: IAutoMovieStagingResult<AutoMovieKinematicsFrameVariation.IVariation> = AutoMovieKinematicsFrameVariation.bound({
      staging, pieces, interval, in: null, frame: { type: "fixed", body, link, site: -1, transform: at },
    });
    if (!found.success) return found;
    bounds.push(found.value);
  }
  return { success: true, value: bounds };
}
