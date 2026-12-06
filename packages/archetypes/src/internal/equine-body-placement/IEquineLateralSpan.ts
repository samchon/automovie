import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import type { IEquineLateralWindow } from "./IEquineLateralWindow";

/**
 * A figure's span on the film clock.
 */
export interface IEquineLateralSpan extends AutoMovieEngineKeyframeSearch.IInterval {
  window: IEquineLateralWindow;
  entered: (t: number) => number;
}
