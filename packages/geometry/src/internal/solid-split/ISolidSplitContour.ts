import type { IAutoMovieVector2 } from "@automovie/interface";

import type { ISolidSplitVertex } from "./ISolidSplitVertex";

export interface ISolidSplitContour {
  vertices: readonly ISolidSplitVertex[];
  points: readonly IAutoMovieVector2[];
  area: number;
  parent: ISolidSplitContour | undefined;
}
