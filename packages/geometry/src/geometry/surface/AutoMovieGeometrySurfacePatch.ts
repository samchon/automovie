import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { layPatch } from "../../internal/surface-patch/layPatch";
import type { IAutoMovieSurfacePatch } from "./IAutoMovieSurfacePatch";

/** Smooth surfaces between given boundary curves. */
export namespace AutoMovieGeometrySurfacePatch {
  /**
   * Lay one smooth surface between closed boundary curves and tell how well it
   * keeps what each segment asks for: the position, the neighbour's tangent
   * plane or its curvature too.
   *
   * The same operation closes a hole, joins a spout to a pot and a branch to a
   * trunk, or blends any number of tube ends into one node. Where nothing but
   * the position is asked, the patch meets its neighbour in a crease.
   *
   * @param input The boundaries and the accuracy.
   * @returns The drawn patch with its measured errors. Where no smooth surface
   *   stands between the boundaries it is the last one drawn, with that finding,
   *   and null only where they bound no surface at all.
   */
  export function lay(
    input: IAutoMovieSurfacePatch.IInput,
  ): IAutoMovieResult<
    IAutoMovieSurfacePatch.IPatch,
    IAutoMovieGeometryError,
    IAutoMovieSurfacePatch.IPatch | null
  > {
    return layPatch(input);
  }
}
