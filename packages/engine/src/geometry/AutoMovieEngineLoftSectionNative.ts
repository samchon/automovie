import type {
  IAutoMovieLoftSectionJet,
  IAutoMovieLoftSectionNative,
  IAutoMovieLoftSectionPhase,
  IAutoMovieLoftViewRead,
  IAutoMoviePolarSector,
  IAutoMovieViewChain,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import * as implementation from "../internal/loft/engineLoftSectionNative";

/**
 * Cartesian readings of the original native scalar generating field. Explicit
 * numeric rejection uses the internal admission error; exceptions raised by
 * input getters are not intercepted or reclassified here.
 *
 * A source that declares touch offsets or quarter split points
 * (`IAutoMovieViewPartTop`) is read as its conic chain
 * (`AutoMovieEngineViewChain`): the guide on support line q stands at its
 * extent along the chart axis and its touch offset across it, with the tangent
 * of that support line; each split point of a quarter stands at its own (u, v)
 * with the tangent at its angle, in the quarter's order; each arc keeps its own
 * shoulder. Every chain reading takes its point and direction from the chain's
 * one ray reader, so Point0 and value read the arc point alone and the
 * derivative capabilities add their jets on that same ray. The chain is G1, so
 * its radius is C1 in phase; at a join whose curvatures differ the second phase
 * derivatives are the starting arc's alone. Such a source therefore has no
 * eight-scalar boundary law (`AutoMovieEngineLoftSectionBoundary` refuses it)
 * and its loft declares C1 (`AutoMovieEngineViewLoft`). A source without them
 * keeps the four-quarter reading unchanged.
 */
export namespace AutoMovieEngineLoftSectionNative {
  /**
   * Prepare the numeric source once when a consumer needs Point0 inversion and
   * a later phase tangent.
   */
  export function curve(
    inputs: IAutoMovieLoftViewRead.IValues,
  ): IAutoMovieLoftSectionNative.ICurve {
    return implementation.curve(inputs);
  }

  /** Prepare finite value/phase geometry using NUMBER alone. */
  export function phase(
    inputs: IAutoMovieLoftViewRead.IValues,
  ): (phi: number) => IAutoMovieLoftSectionPhase {
    return implementation.phase(inputs);
  }

  /**
   * Prepare the existing radial phase jet without inspection partitions.
   *
   * @throws AutoMovieEngineLoftAdmissionError when a split-quarter chain's
   *   inputs or jets are refused, or a phase has no admitted reading; Error
   *   from `AutoMovieEngineViewConic.radius` for a four-quarter phase without
   *   an admitted ray.
   */
  export function radial(
    inputs: IAutoMovieLoftViewRead.IValues,
  ): (phi: number) => IAutoMoviePolarSector.Jet {
    return implementation.radial(inputs);
  }

  /**
   * Prepare the original radius value required by scalar dimension constraints.
   *
   * @throws AutoMovieEngineLoftAdmissionError when a split-quarter chain's
   *   inputs or chain are refused, or a phase has no admitted reading; Error
   *   from `AutoMovieEngineViewConic.value` for a four-quarter phase without a
   *   positive admitted radius.
   */
  export function value(
    inputs: IAutoMovieLoftViewRead.IValues,
  ): (phi: number) => number {
    return implementation.value(inputs);
  }

  /** The numeric chain of a source declaring touch offsets or split points. */
  export function chain(
    inputs: IAutoMovieLoftViewRead.IValues,
  ): IAutoMovieResult<IAutoMovieViewChain.ISection, IAutoMovieGeometryError, null> {
    return implementation.chain(inputs);
  }

  /** Prepare exactly the finite Cartesian value capability of the native source. */
  export function point(
    inputs: IAutoMovieLoftViewRead.IValues,
  ): (phi: number) => [number, number] {
    return implementation.point(inputs);
  }

  /** Prepare actual physical source2 and retain its one numeric primal lookup. */
  export function jet(
    inputs: IAutoMovieLoftViewRead.IJets,
  ): (phi: number) => IAutoMovieLoftSectionJet {
    return implementation.jet(inputs);
  }
}
