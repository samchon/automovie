import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";

/** Request tokens awaiting admission by the production renderer. */
export interface IRenderCommandOptions extends Omit<
  AutoMovieHostRender.IOptions,
  "request" | "passes" | "pose"
> {
  request: Map<string, string>;
}
