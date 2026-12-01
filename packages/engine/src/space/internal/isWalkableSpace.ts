import {
  type IAutoMoviePreparedSpace,
  IAutoMovieSpace,
} from "@automovie/interface";

import { heightAtSpace } from "./heightAtSpace";
import { AutoMovieEngineSpace } from "../AutoMovieEngineSpace";

/*
 * Answer whether the canonical walking-height query returns a height.
 */
export function isWalkableSpace(
  space: IAutoMovieSpace,
  x: number,
  z: number,
  prepared: IAutoMoviePreparedSpace = AutoMovieEngineSpace.prepareSpace(space),
): boolean {
  return heightAtSpace(space, x, z, prepared) !== null;
}
