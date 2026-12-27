import type {
  IAutoMovieGroundQueryPoint,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import { prepareWorldGround } from "./prepareWorldGround";

/** Prepare the height of the ground under a point, null where there is none. */
export function prepareReadGroundHeight(
  surfaces: readonly IAutoMovieWorldSurface[],
): (point: IAutoMovieGroundQueryPoint) => number | null {
  const under: ReturnType<typeof prepareWorldGround> = prepareWorldGround(
    surfaces,
  );
  return (point: IAutoMovieGroundQueryPoint): number | null =>
    under(point)?.height ?? null;
}
