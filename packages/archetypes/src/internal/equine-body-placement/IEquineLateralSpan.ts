import { AutoMovieCoreKeyframeSearch } from "@automovie/core";

import type { IEquineLateralWindow } from "./IEquineLateralWindow";

/**
 * A figure's span on the film clock.
 */
export interface IEquineLateralSpan extends AutoMovieCoreKeyframeSearch.IInterval {
  window: IEquineLateralWindow;
  entered: (t: number) => number;
}
