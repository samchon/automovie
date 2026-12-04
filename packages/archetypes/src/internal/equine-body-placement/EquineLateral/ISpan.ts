import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import type { IWindow } from "./IWindow";

/**
 * A figure's span on the film clock.
 */
export interface ISpan extends AutoMovieEngineKeyframeSearch.IInterval {
  window: IWindow;
  entered: (t: number) => number;
}
