import {
  type IAutoMoviePreparedSpace,
  IAutoMovieSpace,
  IAutoMovieSurface,
} from "@automovie/interface";
import { surfaceHeightAtSpace } from "./surfaceHeightAtSpace";
import { AutoMovieEngineSpace } from "../AutoMovieEngineSpace";

/*
 * Select the topmost surface at an XZ query, including non-walkable surfaces.
 */
export function surfaceAtSpace(
  space: IAutoMovieSpace,
  x: number,
  z: number,
  prepared: IAutoMoviePreparedSpace = AutoMovieEngineSpace.prepareSpace(space),
): IAutoMovieSurface | null {
  let best: IAutoMovieSurface | null = null;
  let bestHeight: number = -Infinity;
  for (const entry of prepared.surfaces) {
    if (!AutoMovieEngineSpace.preparedSurfaceContains(entry, x, z)) continue;
    const surface: IAutoMovieSurface = entry.surface;
    const height: number = surfaceHeightAtSpace(surface, x, z);
    if (height > bestHeight) {
      best = surface;
      bestHeight = height;
    }
  }
  return best;
}
