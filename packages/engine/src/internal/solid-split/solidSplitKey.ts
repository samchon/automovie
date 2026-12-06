import type { IAutoMovieVector3 } from "@automovie/interface";

import { solidSplitPointKey } from "./solidSplitPointKey";

export function solidSplitKey(point: IAutoMovieVector3): string {
  return solidSplitPointKey(point.x, point.y, point.z);
}
