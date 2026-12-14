import type { IAutoMovieVector3 } from "@automovie/interface";

import { trimNumber } from "./trimNumber";

export function axisText(axis: IAutoMovieVector3): string {
  return `${trimNumber(axis.x)}, ${trimNumber(axis.y)}, ${trimNumber(axis.z)}`;
}
