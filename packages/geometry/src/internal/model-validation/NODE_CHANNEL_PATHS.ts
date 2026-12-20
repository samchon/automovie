import type { IAutoMovieNodeChannel } from "@automovie/interface";

export const NODE_CHANNEL_PATHS: Set<IAutoMovieNodeChannel["path"]> =
  new Set<IAutoMovieNodeChannel["path"]>([
    "translation",
    "rotation",
    "scale",
    "weights",
  ]);
