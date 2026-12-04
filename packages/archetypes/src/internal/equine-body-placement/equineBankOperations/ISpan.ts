import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import { AutoMovieArchetypeEquineBank } from "../../../animals/AutoMovieArchetypeEquineBank";

/**
   * A slide's span on the film clock.
   */
export interface ISpan extends AutoMovieEngineKeyframeSearch.IInterval {
  window: AutoMovieArchetypeEquineBank.IWindow;
}
