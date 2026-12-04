import type { IAutoMovieViewAxis } from "@automovie/interface";

import { straight } from "./straight";

export function horizontal(): IAutoMovieViewAxis.IAxis {
  return straight([0, 0, 0], [1, 0, 0], [0, 0, 1]);
}
