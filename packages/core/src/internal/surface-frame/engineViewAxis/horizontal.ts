import type { IAutoMovieViewAxis } from "@automovie/interface";

import { straight } from "./straight";

/** Level plane at each world height, the framed twin of an unframed layer. */
export function horizontal(): IAutoMovieViewAxis.IAxis {
  return straight([0, 0, 0], [1, 0, 0], [0, 0, 1]);
}
