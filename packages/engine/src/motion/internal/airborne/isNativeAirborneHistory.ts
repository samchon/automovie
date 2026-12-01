import type { IAutoMovieIntegrateAirborneRotation } from "@automovie/interface";

import type { IAirborneNativeHistory } from "./IAirborneNativeHistory";

/*
 * Recognize a native pure-history reader for operation-local stage sharing. It
 * proves construction, not smoothness or constant shape.
 */
export function isNativeAirborneHistory(
  history: IAutoMovieIntegrateAirborneRotation.IHistory & IAirborneNativeHistory,
): boolean {
  return history.native === true || history.constantState !== undefined;
}
