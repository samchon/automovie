import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { ILengthTable } from "./ILengthTable";
import type { IStraightLimits } from "./IStraightLimits";
import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingTrack } from "./ITimingTrack";
import { JERK_CLOSENESS } from "./JERK_CLOSENESS";
import { LENGTH_CLOSENESS } from "./LENGTH_CLOSENESS";
import { firstSlope } from "./firstSlope";
import { knotSeconds } from "./knotSeconds";
import { placeAtLength } from "./placeAtLength";
import { refusePath } from "./refusePath";
import { slopeAt } from "./slopeAt";
import { trackPiece } from "./trackPiece";

/** Shares of a piece at which its speed and acceleration are compared. */
const PROBES: readonly number[] = [
  0,
  (1 - 1 / Math.sqrt(3)) / 2,
  0.5,
  (1 + 1 / Math.sqrt(3)) / 2,
  1,
];

/**
 * Write a course over the length of a way as cubics of its parameter.
 *
 * Every piece has the place and the speed of the course at both ends and lies in one
 * piece of the way, because the change of its slope may jump between two. It is halved until
 * its speed and acceleration along the length miss those of the course by less than the
 * closeness, a share of their limits. Between its ends the speed of such a piece misses
 * most at the two inner probes, and the acceleration at the ends and in the middle. A limit
 * of the change of acceleration has to be kept at the same places. A very short piece has
 * the derivatives of the course at its begin.
 *
 * @param law The length over the seconds.
 */
export function lengthPieces(
  track: ITimingTrack,
  table: ILengthTable,
  limits: IStraightLimits,
  law: ITimingPieces,
  tolerance: number = 1e-6,
): IAutoMovieStagingResult<ITimingPieces> {
  const { cubicAcceleration, cubicRange, cubicRate, cubicValue, writeCubicPiece }: typeof AutoMovieGeometryCubicPieceOperations =
    AutoMovieGeometryCubicPieceOperations;
  const cellCount: number = law.times.length - 1;
  const wanted: Float64Array = new Float64Array(4);
  let top: number = 0;
  let minSpan: number = Infinity;
  for (let cell: number = 0; cell < cellCount; ++cell) {
    const base: number = 4 * cell;
    const span: number = law.times[cell + 1]! - law.times[cell]!;
    if (span > 0 && span < minSpan) minSpan = span;
    wanted[0] = law.coefficients[base]!;
    wanted[1] = law.coefficients[base + 1]!;
    wanted[2] = law.coefficients[base + 2]!;
    wanted[3] = law.coefficients[base + 3]!;
    const peak: number = cubicRange(
      wanted,
      0,
      0,
      span,
      1,
    ).greatest;
    if (peak > top) top = peak;
  }
  const pull: number = Math.min(limits.gain, limits.braking);
  const times: number[] = [0];
  const coefficients: number[] = [];
  const cubic: Float64Array = new Float64Array(4);
  const totalDuration: number = law.times[cellCount]!;
  const cutTolerance: number = Math.min(
    tolerance * 0.1,
    totalDuration * SHORT_PIECE * 0.01,
  );
  const cutsOf = knotSeconds(table, cutTolerance > 0 ? cutTolerance : undefined);
  const speedAllowance: number = LENGTH_CLOSENESS * top;
  const pullAllowance: number = LENGTH_CLOSENESS * pull;
  const jerkLimit: number = limits.jerk * (1 - JERK_CLOSENESS);
  const cellSpan: number = minSpan < Infinity ? minSpan : totalDuration;
  const pieceSpan: number = Math.min(
    cellSpan,
    totalDuration / Math.max(table.places.length - 1, 1),
  );
  const jerkSpan: number = pieceSpan / 8;
  const placeTolerance: number | undefined = (() => {
    if (!(tolerance > 0)) return undefined;
    let cap: number = 0.01 * tolerance * (top > 0 ? top : 1);
    if (speedAllowance > 0 && pieceSpan > 0)
      cap = Math.min(cap, 1e-4 * speedAllowance * pieceSpan);
    if (pullAllowance > 0 && pieceSpan > 0)
      cap = Math.min(cap, 1e-4 * pullAllowance * pieceSpan * pieceSpan);
    if (limits.jerk < Infinity && limits.jerk > 0 && jerkSpan > 0)
      cap = Math.min(
        cap,
        1e-5 * JERK_CLOSENESS * limits.jerk * jerkSpan * jerkSpan * jerkSpan,
      );
    return cap > 0 && cap < Infinity ? cap : undefined;
  })();
  // A shared end has one inverse, even when the next cubic gives it another rate.
  let previous: { readonly length: number; readonly at: ReturnType<typeof placeAtLength> } | undefined;
  let visits: number = 0;
  for (let cell: number = 0; cell < cellCount; ++cell) {
    const base: number = 4 * cell;
    wanted[0] = law.coefficients[base]!;
    wanted[1] = law.coefficients[base + 1]!;
    wanted[2] = law.coefficients[base + 2]!;
    wanted[3] = law.coefficients[base + 3]!;
    const begin: number = law.times[cell]!;
    type End = readonly [place: number, rate: number];
    const cuts: readonly number[] = cutsOf(wanted, law.times[cell + 1]! - begin);
    const open: [number, number, number, number, number, End?, End?][] = [];
    for (let idx: number = cuts.length - 2; idx >= 0; --idx)
      open.push([cuts[idx]!, cuts[idx + 1]!, 0, Infinity, 0]);
    for (let next = open.pop(); next !== undefined; next = open.pop()) {
      ++visits;
      const [from, to, depth, parentMiss, stall, low, high] = next;
      const ends: readonly [End, End] = [low ?? at(from), high ?? at(to)];
      const part: number = trackPiece(
        track.knots,
        (ends[0][0] + ends[1][0]) / 2,
      );
      const time: number = to - from;
      const [begins, rate]: readonly [number, number] = ends[0];
      if (time > SHORT_PIECE * totalDuration)
        writeCubicPiece(cubic, 0, time, begins, rate, ...ends[1]);
      else {
        const [slope, change, bend] = slopeAt(track, part, begins);
        const push: number = (cubicAcceleration(wanted, 0, from) -
          change * (rate * rate)) /
          slope;
        cubic.set([
          begins,
          rate,
          push / 2,
          (6 * wanted[3]! - 3 * change * rate * push - bend * rate * (rate * rate)) / (6 * slope),
        ]);
      }
      let worstMiss: number = 0;
      for (let p: number = 0; p < PROBES.length; ++p) {
        const second: number = PROBES[p]! * time;
        const [slope, change, bend] = slopeAt(track, part, cubicValue(cubic, 0, second));
        const r: number = cubicRate(cubic, 0, second);
        const push: number = cubicAcceleration(cubic, 0, second);
        const speedErr: number = Math.abs(slope * r - cubicRate(wanted, 0, from + second));
        if (speedErr > speedAllowance) {
          const ratio: number = speedAllowance > 0 ? speedErr / speedAllowance : Infinity;
          if (ratio > worstMiss) worstMiss = ratio;
        }
        const pullErr: number = Math.abs(slope * push + change * (r * r) - cubicAcceleration(wanted, 0, from + second));
        if (pullErr > pullAllowance) {
          const ratio: number = pullAllowance > 0 ? pullErr / pullAllowance : Infinity;
          if (ratio > worstMiss) worstMiss = ratio;
        }
        if (limits.jerk < Infinity) {
          const jerkErr: number = Math.abs(6 * slope * cubic[3]! + 3 * change * r * push + bend * r * (r * r));
          if (jerkErr > jerkLimit) {
            const ratio: number = jerkLimit > 0 ? jerkErr / jerkLimit : Infinity;
            if (ratio > worstMiss) worstMiss = ratio;
          }
        }
      }
      if (worstMiss === 0) {
        times.push(begin + to);
        coefficients.push(cubic[0]!, cubic[1]!, cubic[2]!, cubic[3]!);
        continue;
      }
      const nextStall: number =
        time <= SHORT_PIECE * totalDuration && worstMiss >= parentMiss * 0.5
          ? stall + 1
          : 0;
      const middle: number = (from + to) / 2;
      if (
        depth === HALVINGS ||
        nextStall >= MAX_STALL ||
        visits >= MAX_SUBDIVISIONS ||
        times.length >= MAX_PIECES ||
        !(middle > from && middle < to)
      )
        return refusePath({
          kind: "undecided",
          value: ends[0][0],
          expected: "A way whose length changes evenly with the parameter",
          reason: `Near ${Number(ends[0][0].toPrecision(6))} the way almost stops to follow its parameter, and no piece of a timing is short enough to keep the limits there.`,
          fix: "Lay the way over its own length, or let it rest at that place.",
        });
      const split: End = at(middle);
      open.push(
        [middle, to, depth + 1, worstMiss, nextStall, split, ends[1]],
        [from, middle, depth + 1, worstMiss, nextStall, ends[0], split],
      );
    }

    function at(second: number): End {
      const length: number = cubicValue(wanted, 0, second);
      if (previous === undefined || !Object.is(length, previous.length))
        previous = {
          length,
          at: placeAtLength(track, table, length, placeTolerance),
        };
      const [place, piece] = previous.at;
      return [
        place,
        cubicRate(wanted, 0, second) / firstSlope(track, piece, place),
      ];
    }
  }
  return { success: true, value: { times, coefficients } };
}

/** Greatest number of times a piece is halved. */
const HALVINGS = 20;

/** Consecutive non-improving halvings before concluding a near-singular slope stalls. */
const MAX_STALL = 3;

/** Cap on output pieces so near-singular inverse slopes cannot explode to 2^HALVINGS. */
const MAX_PIECES = 16384;

/** Cap on total subdivision attempts across a timing law. */
const MAX_SUBDIVISIONS = 32768;

/**
 * Longest piece that is written from the derivatives at its begin, a share of the time.
 *
 * Places have rounding, which a division by the third power of a shorter time would blow
 * up. What such a piece misses at its end grows by the fourth power and is below rounding.
 */
const SHORT_PIECE = 1e-4;
