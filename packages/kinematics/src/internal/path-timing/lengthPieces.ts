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
  const cubics: readonly Float64Array[] = law.times.slice(1).map(
    (_, cell: number): Float64Array =>
      Float64Array.from(law.coefficients.slice(4 * cell, 4 * cell + 4)),
  );
  const top: number = cubics.reduce(
    (most: number, cubic: Float64Array, cell: number): number =>
      Math.max(
        most,
        cubicRange(cubic, 0, 0, law.times[cell + 1] - law.times[cell], 1).greatest,
      ),
    0,
  );
  const pull: number = Math.min(limits.gain, limits.braking);
  const times: number[] = [0];
  const coefficients: number[] = [];
  const cubic: Float64Array = new Float64Array(4);
  const totalDuration: number = law.times[law.times.length - 1]!;
  const cutTolerance: number = Math.min(
    tolerance * 0.1,
    totalDuration * SHORT_PIECE * 0.01,
  );
  const cutsOf = knotSeconds(table, cutTolerance > 0 ? cutTolerance : undefined);
  // A shared end has one inverse, even when the next cubic gives it another rate.
  let previous: { readonly length: number; readonly at: ReturnType<typeof placeAtLength> } | undefined;
  for (const [cell, wanted] of cubics.entries()) {
    const begin: number = law.times[cell];
    type End = readonly [place: number, rate: number];
    const open: [number, number, number, End?, End?][] = cutsOf(wanted, law.times[cell + 1] - begin)
      .map((
        second: number,
        at: number,
        all: readonly number[],
      ): [number, number, number] => [second, all[at + 1], 0])
      .slice(0, -1)
      .reverse();
    for (let next = open.pop(); next !== undefined; next = open.pop()) {
      const [from, to, depth, low, high] = next;
      const ends: readonly [End, End] = [low ?? at(from), high ?? at(to)];
      const part: number = trackPiece(
        track.knots,
        (ends[0][0] + ends[1][0]) / 2,
      );
      const time: number = to - from;
      const [begins, rate]: readonly [number, number] = ends[0];
      if (time > SHORT_PIECE * law.times[law.times.length -
        1])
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
          (6 * wanted[3] - 3 * change * rate * push - bend * rate * (rate * rate)) / (6 * slope),
        ]);
      }
      const good: boolean = PROBES.every((share: number): boolean => {
        const second: number = share * (to - from);
        const [slope, change, bend] = slopeAt(track, part, cubicValue(cubic, 0, second));
        const rate: number = cubicRate(cubic, 0, second);
        const push: number = cubicAcceleration(cubic, 0, second);
        return (
          Math.abs(slope * rate - cubicRate(wanted, 0, from + second)) <= LENGTH_CLOSENESS * top &&
          Math.abs(slope * push + change * (rate * rate) - cubicAcceleration(wanted, 0, from + second)) <= LENGTH_CLOSENESS * pull &&
          (limits.jerk === Infinity ||
            Math.abs(6 * slope * cubic[3] + 3 * change * rate * push + bend * rate * (rate * rate)) <= limits.jerk * (1 - JERK_CLOSENESS))
        );
      });
      if (good) {
        times.push(begin + to);
        coefficients.push(...cubic);
        continue;
      }
      if (depth === HALVINGS)
        return refusePath({
          kind: "undecided",
          value: ends[0][0],
          expected: "A way whose length changes evenly with the parameter",
          reason: `Near ${Number(ends[0][0].toPrecision(6))} the way almost stops to follow its parameter, and no piece of a timing is short enough to keep the limits there.`,
          fix: "Lay the way over its own length, or let it rest at that place.",
        });
      const middle: number = (from + to) / 2;
      const split: End = at(middle);
      open.push(
        [middle, to, depth + 1, split, ends[1]],
        [from, middle, depth + 1, ends[0], split],
      );
    }

    function at(second: number): End {
      const length: number = cubicValue(wanted, 0, second);
      if (previous === undefined || !Object.is(length, previous.length))
        previous = { length, at: placeAtLength(track, table, length) };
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

/**
 * Longest piece that is written from the derivatives at its begin, a share of the time.
 *
 * Places have rounding, which a division by the third power of a shorter time would blow
 * up. What such a piece misses at its end grows by the fourth power and is below rounding.
 */
const SHORT_PIECE = 1e-4;
