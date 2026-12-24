import type { IAutoMovieRenderDrawable } from "@automovie/interface";

/** One thing that a frame draws outside the scene nodes, as the mask names it. */
export type IFrameDrawable = Pick<
  IAutoMovieRenderDrawable,
  "id" | "kind" | "label" | "owner" | "nodes"
>;
