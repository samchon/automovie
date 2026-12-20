import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxisJet,
} from "@automovie/interface";

import * as implementation from "../../internal/surface-frame/engineViewAxisJet";

/**
 * Analytic derivatives of an axis's own frame in station or a selected
 * coordinate.
 */
export namespace AutoMovieGeometryViewAxisJet {
  /**
   * Jet of fixed chart directions and an analytically differentiated moving
   * origin.
   */
  export function fixed(
    value: IAutoMovieLoftSectionFrame,
    first: AutoMovieVector3Tuple,
    second: AutoMovieVector3Tuple,
  ): IAutoMovieViewAxisJet.IJet {
    return implementation.fixed(value, first, second);
  }

  /**
   * Carry a regular station-frame jet into an explicitly selected root/angle
   * coordinate.
   */
  export function parameter(
    jet: IAutoMovieViewAxisJet.IJet,
    coordinate: IAutoMovieConstructionOutlineParameter | undefined,
    station: number,
  ): IAutoMovieViewAxisJet.IJet | null {
    return implementation.parameter(jet, coordinate, station);
  }
}
