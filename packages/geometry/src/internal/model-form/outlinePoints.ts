import type {
  IAutoMovieModelOutlinePoint,
  IAutoMovieVector2,
} from "@automovie/interface";

import { ellipsePoints } from "./ellipsePoints";

export function outlinePoints(
  items: readonly IAutoMovieModelOutlinePoint[],
): IAutoMovieVector2[] {
  return items.flatMap((item): IAutoMovieVector2[] => {
    if ("center" in item) return ellipsePoints(item);
    if ("x" in item) return [item];
    throw new RangeError("Resolve the outline anchor before construction");
  });
}
