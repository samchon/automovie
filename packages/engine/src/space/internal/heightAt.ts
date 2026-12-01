import {
  type IAutoMoviePreparedSpace,
  IAutoMovieSpace,
  IAutoMovieSurface,
} from "@automovie/interface";
import { surfaceAt } from "./surfaceAt";
import { surfaceHeightAt } from "./surfaceHeightAt";
import { AutoMovieEngineSpace } from "../AutoMovieEngineSpace";

/*
 * Read the topmost walkable surface height, or null over absent or no-go tops.
 */
export function heightAt(
  space: IAutoMovieSpace,
  x: number,
  z: number,
  prepared: IAutoMoviePreparedSpace = AutoMovieEngineSpace.prepareSpace(space),
): number | null {
  const surface: IAutoMovieSurface | null = surfaceAt(space, x, z, prepared);
  if (surface === null) return null;
  if (!space.walkable.includes(surface.id)) return null;
  return surfaceHeightAt(surface, x, z);
}
