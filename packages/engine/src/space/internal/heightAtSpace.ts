import {
  type IAutoMoviePreparedSpace,
  IAutoMovieSpace,
  IAutoMovieSurface,
} from "@automovie/interface";
import { surfaceAtSpace } from "./surfaceAtSpace";
import { surfaceHeightAtSpace } from "./surfaceHeightAtSpace";
import { AutoMovieEngineSpace } from "../AutoMovieEngineSpace";

/*
 * Read the topmost walkable surface height, or null over absent or no-go tops.
 */
export function heightAtSpace(
  space: IAutoMovieSpace,
  x: number,
  z: number,
  prepared: IAutoMoviePreparedSpace = AutoMovieEngineSpace.prepareSpace(space),
): number | null {
  const surface: IAutoMovieSurface | null = surfaceAtSpace(space, x, z, prepared);
  if (surface === null) return null;
  if (!space.walkable.includes(surface.id)) return null;
  return surfaceHeightAtSpace(surface, x, z);
}
