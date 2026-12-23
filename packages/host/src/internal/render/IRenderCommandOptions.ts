import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";

/** Request tokens awaiting admission by the production renderer. */
export interface IRenderCommandOptions extends Omit<
  AutoMovieHostRender.IOptions,
  "request" | "passes" | "pose" | "landmarks"
> {
  request: Map<string, string>;

  /** Path of the JSON file with the bound surface points, when given. */
  landmarks?: string;
}
