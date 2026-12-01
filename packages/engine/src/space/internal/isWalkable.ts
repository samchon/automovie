import {
  type IAutoMoviePreparedSpace,
  IAutoMovieSpace,
} from "@automovie/interface";

import { heightAt } from "./heightAt";
import { AutoMovieEngineSpace } from "../AutoMovieEngineSpace";

/*
 * Answer whether the canonical walking-height query returns a height.
 */
export function isWalkable(
  space: IAutoMovieSpace,
  x: number,
  z: number,
  prepared: IAutoMoviePreparedSpace = AutoMovieEngineSpace.prepareSpace(space),
): boolean {
  return heightAt(space, x, z, prepared) !== null;
}
