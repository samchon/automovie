import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import type { ISolidSplitVertex } from "./ISolidSplitVertex";

export interface ISolidSplitContour {
  vertices: readonly ISolidSplitVertex[];
  points: readonly IAutoMoviePlanarPoint[];
  area: number;
  parent: ISolidSplitContour | undefined;
}
