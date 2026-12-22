import type {
  IAutoMovieConstructionParallelAxis,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import { from as prepareFrom } from "../../internal/surface-frame/engineViewParallelAxis/from";

/**
 * Parallel source planes: fixed chart axes translated by three admitted
 * source-coordinate curves, independent of the origin path's tangent.
 */
export namespace AutoMovieGeometryViewParallelAxis {
  /**
   * Prepare the source axis from its authoritative metre declaration, retaining
   * that same declaration for tree serialization.
   */
  export function from(
    declaration: IAutoMovieConstructionParallelAxis,
  ): IAutoMovieResult<IAutoMovieViewAxis.IAxis, IAutoMovieGeometryError, null> {
    return prepareFrom(declaration);
  }
}
