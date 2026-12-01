import {
  type IAutoMoviePreparedSpace,
  IAutoMovieSpace,
} from "@automovie/interface";

import { heightAt } from "./heightAt";
import { AutoMovieEngineSpace } from "../AutoMovieEngineSpace";

/*
 * Prepare a space once and expose its walking height as a ground callback.
 */
export function spaceGround(
  space: IAutoMovieSpace,
  fallback: number = 0,
): (x: number, z: number) => number {
  const prepared: IAutoMoviePreparedSpace = AutoMovieEngineSpace.prepareSpace(space);
  return (x: number, z: number): number =>
    heightAt(space, x, z, prepared) ?? fallback;
}
