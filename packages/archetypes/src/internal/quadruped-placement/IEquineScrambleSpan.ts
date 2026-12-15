import type { AutoMovieCoreKeyframeSearch } from "@automovie/core";

import type { AutoMovieArchetypeEquineScramble } from "../../animals/equine/AutoMovieArchetypeEquineScramble";
import type { IEquineScrambleBound } from "./IEquineScrambleBound";

/**
 * A window's span, with the search of its bounds.
 */
export interface IEquineScrambleSpan
  extends AutoMovieCoreKeyframeSearch.IInterval {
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
