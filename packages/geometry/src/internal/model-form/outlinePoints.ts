import type {
  IAutoMovieModelOutlinePoint,
  IAutoMovieVector2,
} from "@automovie/interface";

import { outlineWays } from "./outlineWays";

export function outlinePoints(
  items: readonly IAutoMovieModelOutlinePoint[],
): IAutoMovieVector2[] {
  return outlineWays(items).flat();
}
