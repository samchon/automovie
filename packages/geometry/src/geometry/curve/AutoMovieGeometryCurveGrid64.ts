import type {
  IAutoMovieCurveGrid64,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import * as implementation from "../../internal/curve/engineCurveGrid64";

/** Deterministic interpolation and tessellation of corresponding curve paths. */
export namespace AutoMovieGeometryCurveGrid64 {
  /**
   * Tessellate a curve grid or report the refused chart or work budget.
   *
   * Path samples contain every span boundary of the supplied paths and every
   * guide. Between them, and between stations, each parameter direction is
   * divided so that one step moves a surface point by at most `resolutionMm`.
   * The bound comes from the cubic control nets and does not limit the distance
   * between the mesh and the surface.
   *
   * A chart too short for its geometry is refused: the slopes of the paths along
   * the stations and every boundary partial must be representable.
   */
  export function tessellate(
    input: IAutoMovieCurveGrid64.IInput,
  ): IAutoMovieResult<IAutoMovieCurveGrid64.IResult, IAutoMovieGeometryError, null> {
    return implementation.tessellate(input);
  }
}
