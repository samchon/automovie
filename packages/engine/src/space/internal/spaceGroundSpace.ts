import {
  type IAutoMoviePreparedSpace,
  IAutoMovieSpace,
} from "@automovie/interface";

import { heightAtSpace } from "./heightAtSpace";
import { AutoMovieEngineSpace } from "../AutoMovieEngineSpace";

/*
 * Prepare a space once and expose its walking height as a ground callback.
 */
export function spaceGroundSpace(
  space: IAutoMovieSpace,
  fallback: number = 0,
): (x: number, z: number) => number {
  const prepared: IAutoMoviePreparedSpace = AutoMovieEngineSpace.prepareSpace(space);
  return (x: number, z: number): number =>
    heightAtSpace(space, x, z, prepared) ?? fallback;
}
