import type { IAutoMovieModelAnchor } from "@automovie/interface";

/** What moves and turns a copy from the repeat's frame to its own. */
export type ModelCopyPlace = Pick<
  IAutoMovieModelAnchor,
  "spread" | "offset" | "turn"
>;
