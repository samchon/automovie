import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IMeasureBound } from "../motion-measuring/IMeasureBound";
import type { ILeadChange } from "../solve-order/ILeadChange";
import type { IRelationShare } from "../solve-order/IRelationShare";
import { bindLead } from "./bindLead";
import { holdValue } from "./holdValue";

/**
 * Write the share that a relation gives over one phase as a curve.
 *
 * A lead that goes over follows `3u^2 - 2u^3` between its two moments, which is a cubic, and
 * so is the difference of two of them. So its part inside the phase is one piece and exact. A stated curve goes through its keys
 * in the same cubics that every other reader of the statement takes, cut at the phase. A
 * relation in which nobody leads gives no part of a place.
 *
 * @returns The curve, or `null` for a stated one of which no key ever comes.
 */
export function writeLead(
  { seconds }: IAutoMovieResolvedSchedule,
  statement: IAutoMovieResolvedStatement,
  share: IRelationShare | null,
  phase: IAutoMovieMotionInterval,
  prepared?: IMeasureBound | null,
): IAutoMovieStagedCurve | null {
  if (share === null || typeof share === "number")
    return holdValue("scalar", [share ?? 0], phase);
  if ("keys" in share) {
    const bound = prepared === undefined ? bindLead(statement, share, seconds) : prepared;
    if (!bound) return null;
    const { cuts, from } = bound;
    if (phase.start === phase.end)
      return holdValue("scalar", [from(phase.start)[0]!], phase);
    // Skip preceding keys without walking the whole declaration per phase.
    let first = 0;
    let after = cuts.length;
    while (first < after) {
      const middle = first + Math.floor((after - first) / 2);
      if (cuts[middle]! <= phase.start) first = middle + 1;
      else after = middle;
    }
    while (after < cuts.length && cuts[after]! < phase.end) ++after;
    const times = new Float64Array(after - first + 2);
    times[0] = phase.start;
    for (let i = first; i < after; ++i) times[i - first + 1] = cuts[i]!;
    times[times.length - 1] = phase.end;
    const pieces: readonly Float64Array[] = Array.from(
      times.subarray(0, -1),
      from,
    );
    return {
      kind: "scalar",
      width: 1,
      times,
      coefficients: Float64Array.from(
        pieces.flatMap((piece) => Array.from(piece)),
      ),
    };
  }
  /** A step from 0 to 1 as it goes on from the begin of the phase. */
  const step = ({ from, to }: ILeadChange): Float64Array => {
    const start: number = seconds[from]!;
    const length: number = seconds[to]! - start;
    // Two leaders of which one ends as the other begins have no time between them.
    if (length <= 0) return Float64Array.of(1, 0, 0, 0);
    const cubic: Float64Array = new Float64Array(4);
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
      cubic,
      0,
      length,
      0,
      0,
      1,
      0,
    );
    if (start < phase.start)
      AutoMovieGeometryCubicPieceOperations.restartCubicPiece(cubic, 0, cubic, 0, phase.start - start);
    return cubic;
  };
  const gained: Float64Array = share.gains
    ? step(share.gains)
    : Float64Array.of(1, 0, 0, 0);
  const yielded: Float64Array = share.yields
    ? step(share.yields)
    : new Float64Array(4);
  const coefficients: Float64Array = gained.map(
    (one: number, power: number): number => {
      const own: number = share.part * (one - yielded[power]!);
      return share.side === 0 ? own : (power === 0 ? 1 : 0) - own;
    },
  );
  return {
    kind: "scalar",
    width: 1,
    times: Float64Array.of(phase.start, phase.end),
    coefficients,
  };
}
