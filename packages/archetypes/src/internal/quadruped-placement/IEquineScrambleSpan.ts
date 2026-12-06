import type { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import type { AutoMovieArchetypeEquineScramble } from "../../animals/AutoMovieArchetypeEquineScramble";
import type { IEquineScrambleBound } from "./IEquineScrambleBound";

/**
 * A window's span, with the search of its bounds.
 */
export interface IEquineScrambleSpan
  extends AutoMovieEngineKeyframeSearch.IInterval {
  /**
   * The authored window.
   */
  window: AutoMovieArchetypeEquineScramble.IWindow;
  /**
   * Its bounds, in time order.
   */
  bounds: readonly IEquineScrambleBound[];
  /**
   * The index of the first bound edge after a second.
   */
  after: (t: number) => number;
}
