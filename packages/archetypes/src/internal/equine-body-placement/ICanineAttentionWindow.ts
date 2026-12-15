import type { AutoMovieCoreKeyframeSearch } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeCanineAttention } from "../../animals/domestic/AutoMovieArchetypeCanineAttention";

/**
 * An attention cue's window on the film clock, with its aim's reader.
 */
export interface ICanineAttentionWindow
  extends AutoMovieCoreKeyframeSearch.IInterval {
  cue: AutoMovieArchetypeCanineAttention.IAttend;
  aim: (t: number) => IAutoMovieVector3;
}
