import type {
  IAutoMovieViewOutline,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import * as implementation from "../internal/curve/engineViewOutlineRead";

/** Value and qualified scalar jets of an already admitted original outline. */
export namespace AutoMovieEngineViewOutlineRead {
  /** Scalar value without derivative work or a qualified-reading allocation. */
  export function value(
    outline: IAutoMovieViewOutline.IOutline,
    station: number,
  ): IAutoMovieGeometryError.IResult<number> {
    return implementation.value(outline, station);
  }

  /**
   * Original value, parameter jets and explicitly available physical station
   * jets.
   */
  export function at(
    outline: IAutoMovieViewOutline.IOutline,
    station: number,
  ): IAutoMovieGeometryError.IResult<IAutoMovieViewOutline.IReading> {
    return implementation.at(outline, station);
  }
}
