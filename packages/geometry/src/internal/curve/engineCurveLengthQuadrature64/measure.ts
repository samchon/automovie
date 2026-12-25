import type {
  AutoMovieVector3Tuple,
  IAutoMovieCurveLengthQuadrature64,
  IAutoMovieError,
  IAutoMovieMeasureCurveLength64,
  IAutoMovieResult,
} from "@automovie/interface";

import { GAUSS_LEGENDRE_8 } from "../../numeric-integration/GAUSS_LEGENDRE_8";
import { roundingBound } from "../../scalar-arithmetic/roundingBound";
import { hypotBinary64 } from "../../binary64/binary64Operations";

/** A part of one piece still to be measured, with its length on eight nodes. */
interface IPart {
  /** Start of the part as a share of its piece. */
  low: number;

  /** End of the part as a share of its piece. */
  high: number;

  /** Length on the eight nodes of the whole part, millimetres. */
  coarse: number;
}

/**
 * Integrate the speed of curve pieces until halving no longer moves the sum by
 * more than a permitted deviation.
 *
 * Each part is measured on eight nodes and again on eight nodes in each half.
 * A part may use the unused deviation of earlier parts of the same piece.
 * Where the difference exceeds that budget both halves go on alone.
 * A part also ends where its difference is no more than the
 * rounding of its own sum, or where its halves have no room for their nodes.
 *
 * @param deviationMm Permitted difference over all pieces, millimetres.
 * @param endpoints Whether both ends of each piece are read first.
 * @param checked Whether a refused derivative is returned as its findings.
 */
export function measure(
  pieces: IAutoMovieMeasureCurveLength64.IPieces,
  deviationMm: number,
  endpoints: boolean,
): IAutoMovieCurveLengthQuadrature64.IMeasureResult;
export function measure<ErrorT extends IAutoMovieError>(
  pieces: readonly (
    | IAutoMovieMeasureCurveLength64.IPiece
    | IAutoMovieMeasureCurveLength64.ICheckedPiece<ErrorT>
  )[],
  deviationMm: number,
  endpoints: boolean,
  checked: true,
): IAutoMovieResult<
  IAutoMovieCurveLengthQuadrature64.IMeasureResult,
  ErrorT,
  null
>;
export function measure<ErrorT extends IAutoMovieError>(
  pieces: readonly (
    | IAutoMovieMeasureCurveLength64.IPiece
    | IAutoMovieMeasureCurveLength64.ICheckedPiece<ErrorT>
  )[],
  deviationMm: number,
  endpoints: boolean,
  checked?: true,
):
  | IAutoMovieCurveLengthQuadrature64.IMeasureResult
  | IAutoMovieResult<
      IAutoMovieCurveLengthQuadrature64.IMeasureResult,
      ErrorT,
      null
    > {
  let overflowedDerivative: boolean = false;
  let underflowingContribution: boolean = false;
  let overflowedContribution: boolean = false;
  let collapsedNode: boolean = false;
  const warnings: ErrorT[] = [];
  if (endpoints)
    for (const piece of pieces) {
      const beginning = speed(piece.derivative, piece.domain.start);
      if (typeof beginning !== "number") return beginning;
      const ending = speed(piece.derivative, piece.domain.end);
      if (typeof ending !== "number") return ending;
    }
  let lengthMm: number = 0;
  let differenceMm: number = 0;
  for (const piece of pieces) {
    const whole = integral(piece, 0, 1);
    if (typeof whole !== "number") return whole;
    collapsedNode ||= !hasRoom(piece, 0, 1);
    const allowance: number = deviationMm / pieces.length;
    let unused: number = 0;
    const parts: IPart[] = [{ low: 0, high: 1, coarse: whole }];
    for (let part = parts.pop(); part !== undefined; part = parts.pop()) {
      const { low, high, coarse }: IPart = part;
      const middle: number = (low + high) / 2;
      if (!hasRoom(piece, low, middle) || !hasRoom(piece, middle, high)) {
        lengthMm += coarse;
        // Nothing measured this part again, so all of it may be missed.
        differenceMm += coarse;
        unused = Math.max(0, unused + allowance * (high - low) - coarse);
        continue;
      }
      const first = integral(piece, low, middle);
      if (typeof first !== "number") return first;
      const second = integral(piece, middle, high);
      if (typeof second !== "number") return second;
      const fine: number = first + second;
      const difference: number = Math.abs(fine - coarse);
      // Depth-first traversal visits accepted parts from left to right.
      // Only they release unused deviation, so no part borrows from a later one.
      const available: number = unused + allowance * (high - low);
      const permitted: number = Math.max(
        available,
        // Eight products and sums on each side, each of a rounded speed.
        roundingBound(32, fine, coarse),
      );
      if (
        difference > permitted &&
        !overflowedDerivative &&
        !overflowedContribution
      )
        parts.push(
          { low: middle, high, coarse: second },
          { low, high: middle, coarse: first },
        );
      else {
        lengthMm += fine;
        differenceMm += difference;
        unused = Math.max(0, available - difference);
      }
    }
  }
  const value: IAutoMovieCurveLengthQuadrature64.IMeasureResult = {
    lengthMm,
    differenceMm,
    overflowedDerivative,
    underflowingContribution,
    overflowedContribution,
    collapsedNode,
  };
  return checked !== true
    ? value
    : warnings.length === 0
      ? { success: true, value }
      : { success: true, value, warnings };

  /**
   * Observe each original norm without applying either public owner's failure
   * policy.
   */
  function speed(
    read:
      | IAutoMovieMeasureCurveLength64.IPiece["derivative"]
      | IAutoMovieMeasureCurveLength64.ICheckedPiece<ErrorT>["derivative"],
    parameter: number,
  ): number | IAutoMovieResult.IFailure<null, ErrorT> {
    const sampled = read(parameter);
    if ("success" in sampled) {
      if (!sampled.success)
        return warnings.length === 0
          ? sampled
          : {
              ...sampled,
              warnings: [...warnings, ...(sampled.warnings ?? [])],
            };
      if (sampled.warnings !== undefined) warnings.push(...sampled.warnings);
    }
    const derivative: Readonly<AutoMovieVector3Tuple> =
      "success" in sampled ? sampled.value : sampled;
    const value: number = hypotBinary64(
      derivative[0],
      derivative[1],
      derivative[2],
    );
    // A finite XYZ derivative can overflow its speed.
    overflowedDerivative ||= value === Infinity;
    return value;
  }

  /** Integrate one part of a piece on eight nodes, millimetres. */
  function integral(
    piece:
      | IAutoMovieMeasureCurveLength64.IPiece
      | IAutoMovieMeasureCurveLength64.ICheckedPiece<ErrorT>,
    low: number,
    high: number,
  ): number | IAutoMovieResult.IFailure<null, ErrorT> {
    const start: number = piece.domain.start;
    const width: number = piece.domain.end - start;
    const share: number = high - low;
    let length: number = 0;
    for (let i: number = 0; i < GAUSS_LEGENDRE_8.nodes.length; ++i) {
      const parameter: number = start + width * nodeShare(low, share, i);
      // Rounding must not send a strict source callback outside its closed
      // chart; a part without room for its nodes is told by `hasRoom`.
      const value = speed(
        piece.derivative,
        Math.min(Math.max(parameter, start), piece.domain.end),
      );
      if (typeof value !== "number") return value;
      const contribution: number =
        (GAUSS_LEGENDRE_8.weights[i]! * value * width * share) / 2;
      underflowingContribution ||= value > 0 && contribution === 0;
      // Detects overflow of this code's own weighted product, not an
      // invalid input.
      overflowedContribution ||= contribution === Infinity;
      length += contribution;
    }
    return length;
  }
}

/** Whether every node of a part lies strictly inside it. */
function hasRoom(
  piece: Pick<IAutoMovieMeasureCurveLength64.IPiece, "domain">,
  low: number,
  high: number,
): boolean {
  const start: number = piece.domain.start;
  const width: number = piece.domain.end - start;
  const from: number = start + width * low;
  const to: number = start + width * high;
  for (let i: number = 0; i < GAUSS_LEGENDRE_8.nodes.length; ++i) {
    const parameter: number = start + width * nodeShare(low, high - low, i);
    if (parameter <= from || parameter >= to) return false;
  }
  return true;
}

/** Place of a node within its piece, as a share of the piece. */
function nodeShare(low: number, share: number, index: number): number {
  return low + (share * (GAUSS_LEGENDRE_8.nodes[index]! + 1)) / 2;
}
