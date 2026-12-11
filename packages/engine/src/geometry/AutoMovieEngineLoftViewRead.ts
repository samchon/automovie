import type {
  IAutoMovieLoftViewRead,
  IAutoMovieLoftViewSource,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import * as implementation from "../internal/loft/engineLoftViewRead";

/**
 * Original scalar values and qualified physical jets for native view
 * evaluation.
 */
export namespace AutoMovieEngineLoftViewRead {
  /** Read finite scalar values without requesting station derivatives. */
  export function values(
    source: IAutoMovieLoftViewSource.ISource,
    station: number,
  ): IAutoMovieGeometryError.IResult<IAutoMovieLoftViewRead.IValues> {
    return implementation.values(source, station);
  }

  /** Read actual physical source2; an unavailable input jet remains unavailable. */
  export function jets(
    source: IAutoMovieLoftViewSource.ISource,
    station: number,
  ): IAutoMovieGeometryError.IResult<IAutoMovieLoftViewRead.IJets> {
    return implementation.jets(source, station);
  }
}
