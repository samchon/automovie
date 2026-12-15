import type {
  AutoMovieLoftSectionLegacyRows,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionJet,
  IAutoMovieLoftSectionLegacy,
  IAutoMovieLoftSectionPhase,
} from "@automovie/interface";

import * as implementation from "../../internal/loft/engineLoftSectionLegacy";

/** The actual legacy spline generating field used by a mixed native boundary. */
export namespace AutoMovieCoreLoftSectionLegacy {
  /** Prepare only the requested station capability of the existing spline field. */
  export function prepare(
    chain: IAutoMovieLoftChain,
    station: number,
    order: 0 | 2,
  ): IAutoMovieLoftSectionLegacy.IPrepared {
    return implementation.prepare(chain, station, order);
  }

  /** Value and two phase derivatives of the actual complete basis. */
  export function phase(
    prepared: IAutoMovieLoftSectionLegacy.IPrepared,
    phi: number,
  ): IAutoMovieLoftSectionPhase {
    return implementation.phase(prepared, phi);
  }

  /** Exact total2 of the declared legacy basis function. */
  export function jet(
    prepared: IAutoMovieLoftSectionLegacy.IPrepared,
    phi: number,
  ): IAutoMovieLoftSectionJet {
    return implementation.jet(prepared, phi);
  }

  /** Define a complete coefficient-polynomial extension of actual endpoint2. */
  export function extend(
    rows: AutoMovieLoftSectionLegacyRows,
    order: number,
    displacement: number,
    derivative: 0 | 2,
  ): IAutoMovieLoftSectionLegacy.IPrepared {
    return implementation.extend(rows, order, displacement, derivative);
  }
}
