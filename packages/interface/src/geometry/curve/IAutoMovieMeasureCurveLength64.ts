import type { IAutoMovieError } from "../../errors/IAutoMovieError";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { AutoMovieVector3Tuple } from "../primitive/AutoMovieVector3Tuple";
import type { IAutoMovieCurveDomain } from "./IAutoMovieCurveDomain";
import type { IAutoMovieCurveLengthMeasurement64 } from "./IAutoMovieCurveLengthMeasurement64";

/** Data and callback contracts shared by the MeasureCurveLength64 operations. */
export namespace IAutoMovieMeasureCurveLength64 {
  /**
   * Measure original three-dimensional source derivatives by eight-point
   * Gauss-Legendre quadrature on parts that are halved to reduce the error,
   * retaining each piece's parameter and
   * millimetres. The derivative is dP/dparameter in mm per parameter unit; its
   * domain supplies that parameter unit, so their product is mm. Pieces need
   * not share a chart. Callbacks are pure and finite on their closed domains,
   * including endpoints. The caller owns the original source, partition,
   * world-frame chain rule and any continuity, closure or anatomical
   * interpretation. Singular/improper endpoint derivatives are unsupported;
   * finite zero speed is permitted.
   *
   * The difference between the parts and their halves is an observation, not an
   * error bound or a certificate of regularity. A feature narrower than the
   * nodes can escape both rules.
   * This uses the existing cubic-length rule (NIST DLMF 3.5(v)); inputs also
   * require representable widths, quadrature nodes and intermediate sums.
   */
  export type IPieces = readonly IPiece[];

  /** Length with a separate verdict on the requested deviation. */
  export interface IMeasurement extends IAutoMovieCurveLengthMeasurement64 {
    /**
     * Only proven establishes the requested accuracy. Sampled means at least
     * one piece supplied no interval reader. Undecided means an interval was
     * unavailable or the bound still exceeded the target at termination.
     */
    accuracy: "sampled" | "undecided" | "proven";
    /** Upper bound on absolute error of the published sum in mm, or null without a finite bound. */
    errorBoundMm: number | null;
  }

  /** Conservative speed enclosures for one source piece. */
  export interface ISpeedBounds {
    /**
     * Maximum number of final panels for interval refinement of this piece.
     *
     * @type uint
     * @minimum 1
     */
    maxPanels: number;
    /**
     * Outward lower and upper bounds on the norm of the original derivative
     * everywhere on [start, end], in mm per parameter unit. Include source
     * rounding. Return null if the interval cannot be enclosed.
     */
    read: (start: number, end: number) => readonly [number, number] | null;
  }

  /** Derivative and parameter bounds of one physical source curve segment. */
  export interface IPiece {
    /** Finite increasing bounds in this derivative's own parameter chart. */
    domain: IAutoMovieCurveDomain;
    /** Original world derivative in mm per domain-parameter unit. */
    derivative: (parameter: number) => Readonly<AutoMovieVector3Tuple>;
    /** Omission leaves the sum sampled. */
    speedBounds?: ISpeedBounds;
  }

  /** Original derivative whose owner may refuse a point in the closed chart. */
  export interface ICheckedPiece<ErrorT extends IAutoMovieError> {
    /** Finite increasing bounds in the derivative's parameter chart. */
    domain: IAutoMovieCurveDomain;

    /** World derivative or the original findings that prevent its realization. */
    derivative: (
      parameter: number,
    ) => IAutoMovieResult<Readonly<AutoMovieVector3Tuple>, ErrorT, null>;
    /** Omission leaves the sum sampled. Derivative findings still propagate. */
    speedBounds?: ISpeedBounds;
  }
}
