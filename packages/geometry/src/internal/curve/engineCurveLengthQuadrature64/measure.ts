import type {
  AutoMovieVector3Tuple,
  IAutoMovieCurveLengthQuadrature64,
  IAutoMovieError,
  IAutoMovieMeasureCurveLength64,
  IAutoMovieResult,
} from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations";
import { GAUSS_LEGENDRE_8 } from "../../numeric-integration/GAUSS_LEGENDRE_8";
import { roundingBound } from "../../scalar-arithmetic/roundingBound";
import { upperSum } from "../../shape-separation/upperSum";
import { boundPositiveProduct64 } from "../engineCurve/boundPositiveProduct64";

const GL_NODES: readonly number[] = GAUSS_LEGENDRE_8.nodes;
const GL_WEIGHTS: readonly number[] = GAUSS_LEGENDRE_8.weights;
const GL_NODE_COUNT: number = GL_NODES.length;
// Outermost Gauss-Legendre nodes: monotonicity implies all nodes lie strictly
// inside (from, to) iff these two extreme nodes do.
let MIN_NODE_HALF: number = 1;
let MAX_NODE_HALF: number = 0;
for (let i: number = 0; i < GL_NODE_COUNT; ++i) {
  const share: number = (GL_NODES[i]! + 1) / 2;
  if (share < MIN_NODE_HALF) MIN_NODE_HALF = share;
  if (share > MAX_NODE_HALF) MAX_NODE_HALF = share;
}

/**
 * Integrate the speed of curve pieces until halving no longer moves the sum by
 * more than a permitted deviation.
 *
 * Each part is measured on eight nodes and again on eight nodes in each half.
 * When all pieces have speed enclosures, their integrals enclose the true
 * length independently of quadrature and its rounding. Otherwise the
 * two rules give only a sampled difference.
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
  const pieceCount: number = pieces.length;
  const starts: Float64Array = new Float64Array(pieceCount);
  const ends: Float64Array = new Float64Array(pieceCount);
  for (let i: number = 0; i < pieceCount; ++i) {
    const domain = pieces[i]!.domain;
    starts[i] = domain.start;
    ends[i] = domain.end;
  }
  if (endpoints) {
    for (let i: number = 0; i < pieceCount; ++i) {
      const piece = pieces[i]!;
      const beginning = speed(piece.derivative, starts[i]!);
      if (typeof beginning !== "number") return beginning;
      const ending = speed(piece.derivative, ends[i]!);
      if (typeof ending !== "number") return ending;
    }
  }
  let lengthMm: number = 0;
  let differenceMm: number = 0;
  let enclosing: boolean = pieces.every((piece) => piece.speedBounds !== undefined);
  let invalidSpeedBounds: boolean = false;
  let lower: number = 0;
  let upper: number = 0;
  const allowance: number = pieceCount > 0 ? deviationMm / pieceCount : 0;
  const lows: number[] = [];
  const highs: number[] = [];
  const coarses: number[] = [];
  piecesLoop: for (let p: number = 0; p < pieceCount; ++p) {
    const derivative = pieces[p]!.derivative;
    const bounds: IAutoMovieMeasureCurveLength64.ISpeedBounds | undefined = pieces[p]!.speedBounds;
    let panels: number = 1;
    const start: number = starts[p]!;
    const end: number = ends[p]!;
    const width: number = end - start;
    const whole = integral(derivative, start, end, width, 0, 1);
    if (typeof whole !== "number") return whole;
    collapsedNode ||= !hasRoom(start, width, 0, 1);
    let unused: number = 0;
    lows.length = 0;
    highs.length = 0;
    coarses.length = 0;
    lows.push(0);
    highs.push(1);
    coarses.push(whole);
    while (lows.length > 0) {
      const low: number = lows.pop()!;
      const high: number = highs.pop()!;
      const coarse: number = coarses.pop()!;
      const middle: number = (low + high) / 2;
      let panelLower: number = 0;
      let panelUpper: number = 0;
      if (enclosing && bounds !== undefined) {
        // Adjacent panels share the same rounded cut. Keep the authored ends
        // even when start + (end - start) differs from end.
        const a: number = low === 0 ? start : Math.max(start, Math.min(end, start + width * low));
        const b: number = high === 1 ? end : Math.max(start, Math.min(end, start + width * high));
        const range: readonly [number, number] | null = a < b ? bounds.read(a, b) : null;
        if (range === null) enclosing = false;
        else if (range[0] < 0 || range[1] < range[0]) {
          enclosing = false;
          invalidSpeedBounds = true;
          break piecesLoop;
        } else {
          panelLower = boundPositiveProduct64(range[0], -upperSum(a, -b), false);
          panelUpper = boundPositiveProduct64(range[1], upperSum(b, -a), true);
        }
      }
      if (
        !hasRoom(start, width, low, middle) ||
        !hasRoom(start, width, middle, high)
      ) {
        lengthMm += coarse;
        if (enclosing) accept(panelLower, panelUpper);
        // Nothing measured this part again, so all of it may be missed.
        differenceMm += coarse;
        unused = Math.max(0, unused + allowance * (high - low) - coarse);
        continue;
      }
      const first = integral(derivative, start, end, width, low, middle);
      if (typeof first !== "number") return first;
      const second = integral(derivative, start, end, width, middle, high);
      if (typeof second !== "number") return second;
      const fine: number = first + second;
      // Both rules can overflow on the same piece.
      const difference: number = fine === Infinity || coarse === Infinity
        ? Infinity : Math.abs(fine - coarse);
      // Depth-first traversal visits accepted parts from left to right.
      // Only they release unused deviation, so no part borrows from a later one.
      const available: number = unused + allowance * (high - low);
      const permitted: number = Math.max(
        available,
        // Eight products and sums on each side, each of a rounded speed.
        roundingBound(32, fine, coarse),
      );
      // An interval containing nearly all of a piece's length can be very
      // narrow. Give it at least one final panel's share of the budget.
      const error: number = enclosing && fine < Infinity
        ? Math.max(upperSum(fine, -panelLower), upperSum(panelUpper, -fine))
        : difference;
      const divide: boolean = enclosing && bounds !== undefined
        ? panels < bounds.maxPanels && error > Math.max(available, allowance / bounds.maxPanels)
        : difference > permitted;
      if (
        divide &&
        !overflowedDerivative &&
        !overflowedContribution &&
        fine < Infinity
      ) {
        ++panels;
        lows.push(middle, low);
        highs.push(high, middle);
        coarses.push(second, first);
      } else {
        lengthMm += fine;
        if (enclosing) accept(panelLower, panelUpper);
        differenceMm += difference;
        unused = Math.max(0, available - error);
      }
    }
  }
  // Never combine opposite infinities after a weighted sum overflows.
  const errorBound: number = enclosing && upper < Infinity && lengthMm < Infinity
    ? Math.max(upperSum(lengthMm, -lower), upperSum(upper, -lengthMm))
    : Infinity;
  const value: IAutoMovieCurveLengthQuadrature64.IMeasureResult = {
    lengthMm,
    differenceMm,
    errorBoundMm: errorBound < Infinity ? errorBound : null,
    invalidSpeedBounds,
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

  function accept(lo: number, hi: number): void {
    lower = -upperSum(-lower, -lo);
    upper = upperSum(upper, hi);
  }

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
    read:
      | IAutoMovieMeasureCurveLength64.IPiece["derivative"]
      | IAutoMovieMeasureCurveLength64.ICheckedPiece<ErrorT>["derivative"],
    start: number,
    end: number,
    width: number,
    low: number,
    high: number,
  ): number | IAutoMovieResult.IFailure<null, ErrorT> {
    const share: number = high - low;
    let length: number = 0;
    for (let i: number = 0; i < GL_NODE_COUNT; ++i) {
      const parameter: number =
        start + width * (low + (share * (GL_NODES[i]! + 1)) / 2);
      // Rounding must not send a strict source callback outside its closed
      // chart; a part without room for its nodes is told by `hasRoom`.
      const clamped: number =
        parameter < start ? start : parameter > end ? end : parameter;
      const value = speed(read, clamped);
      if (typeof value !== "number") return value;
      const contribution: number = (GL_WEIGHTS[i]! * value * width * share) / 2;
      underflowingContribution ||= value > 0 && contribution === 0;
      // Detects overflow of this code's own weighted product, not an
      // invalid input.
      overflowedContribution ||= contribution === Infinity;
      length += contribution;
    }
    return length;
  }
}

/** Whether every node of a part lies strictly inside it (checked via outermost pair). */
function hasRoom(
  start: number,
  width: number,
  low: number,
  high: number,
): boolean {
  const from: number = start + width * low;
  const to: number = start + width * high;
  const share: number = high - low;
  const minParam: number = start + width * (low + share * MIN_NODE_HALF);
  if (minParam <= from || minParam >= to) return false;
  const maxParam: number = start + width * (low + share * MAX_NODE_HALF);
  return maxParam > from && maxParam < to;
}
