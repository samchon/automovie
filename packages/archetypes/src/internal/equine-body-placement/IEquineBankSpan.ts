import { AutoMovieCoreKeyframeSearch } from "@automovie/core";

import { AutoMovieArchetypeEquineBank } from "../../animals/AutoMovieArchetypeEquineBank";

/**
   * A slide's span on the film clock.
   */
export interface IEquineBankSpan extends AutoMovieCoreKeyframeSearch.IInterval {
  window: AutoMovieArchetypeEquineBank.IWindow;
}
