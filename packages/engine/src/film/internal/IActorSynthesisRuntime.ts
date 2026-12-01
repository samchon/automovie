import type { IAutoMovieActorContext } from "@automovie/interface";
import { IAutoMovieVector3 } from "@automovie/interface";

/** The live actor contexts and node positions an actor synthesizer resumes. */
export interface IMakeActorSynthesizerLive {
  contexts: Map<string, IAutoMovieActorContext>;
  nodes: Map<string, IAutoMovieVector3>;
}
