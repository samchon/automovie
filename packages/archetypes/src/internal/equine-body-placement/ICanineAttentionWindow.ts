import type { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeCanineAttention } from "../../animals/AutoMovieArchetypeCanineAttention";

/**
 * An attention cue's window on the film clock, with its aim's reader.
 */
export interface ICanineAttentionWindow
  extends AutoMovieEngineKeyframeSearch.IInterval {
  cue: AutoMovieArchetypeCanineAttention.IAttend;
  aim: (t: number) => IAutoMovieVector3;
}
