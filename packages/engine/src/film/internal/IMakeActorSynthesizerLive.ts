import type { IAutoMovieActorContext } from "@automovie/interface";
import { IAutoMovieVector3 } from "@automovie/interface";

export interface IMakeActorSynthesizerLive {
  contexts: Map<string, IAutoMovieActorContext>;
  nodes: Map<string, IAutoMovieVector3>;
}
