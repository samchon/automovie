import type { IAutoMovieModelOutlinePoint, IAutoMovieProfilePoint } from "@automovie/interface";

import { ellipsePoints } from "./ellipsePoints";

export function outlinePoints(items: readonly IAutoMovieModelOutlinePoint[]): IAutoMovieProfilePoint[] {
  return items.flatMap((item): IAutoMovieProfilePoint[] => {
    if ("center" in item) return ellipsePoints(item);
    if ("x" in item) return [item];
    throw new RangeError("Resolve the outline anchor before construction");
  });
}
