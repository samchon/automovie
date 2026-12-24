import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import * as implementation from "../../internal/curve/engineViewOutlineRead";
import type { IAutoMovieViewOutline } from "../loft/IAutoMovieViewOutline";

/** Value and qualified scalar jets of an already admitted original outline. */
export namespace AutoMovieGeometryViewOutlineRead {
  /** Scalar value without derivative work or a qualified-reading allocation. */
  export function value(
    outline: IAutoMovieViewOutline.IOutline,
    station: number,
  ): IAutoMovieResult<number, IAutoMovieGeometryError, null> {
    return implementation.value(outline, station);
  }

  /**
   * Original value, parameter jets and explicitly available physical station
   * jets.
   */
  export function at(
    outline: IAutoMovieViewOutline.IOutline,
    station: number,
  ): IAutoMovieResult<IAutoMovieViewOutline.IReading, IAutoMovieGeometryError, null> {
    return implementation.at(outline, station);
  }
}
