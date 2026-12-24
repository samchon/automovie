import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { ILengthTable } from "./ILengthTable";
import type { IStraightLimits } from "./IStraightLimits";
import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingProfile } from "./ITimingProfile";
import type { ITimingTrack } from "./ITimingTrack";
import { LENGTH_CLOSENESS } from "./LENGTH_CLOSENESS";
import { knotSeconds } from "./knotSeconds";
import { placeAtLength } from "./placeAtLength";
import { profilePieces } from "./profilePieces";
import { refusePath } from "./refusePath";
import { slopeAt } from "./slopeAt";
import { trackPiece } from "./trackPiece";

/** Shares of a piece at which its speed and acceleration are compared. */
const PROBES: readonly number[] = [0, (1 - 1 / Math.sqrt(3)) / 2, 0.5, (1 + 1 / Math.sqrt(3)) / 2, 1];

/** Greatest number of times a piece is halved. */
const HALVINGS = 20;

/**
 * Write a profile over the length of a way as cubics of its parameter.
 *
 * Every piece has the place and the speed of the profile at both ends and lies in one
 * piece of the way, because the change of its slope may jump between two. It is halved until
 * its speed and acceleration along the length miss those of the profile by less than the
 * closeness, a share of their limits. Between its ends the speed of such a piece misses
 * most at the two inner probes, and the acceleration at the ends and in the middle.
 */
export function lengthPieces(
  track: ITimingTrack,
  table: ILengthTable,
  limits: IStraightLimits,
  profile: ITimingProfile,
): IAutoMovieStagingResult<ITimingPieces> {
  const { cubicAcceleration, cubicRate, cubicValue, writeCubicPiece }: typeof AutoMovieGeometryCubicPieceOperations =
    AutoMovieGeometryCubicPieceOperations;
  const law: ITimingPieces = profilePieces(profile);
  const top: number = Math.min(limits.speed, Math.sqrt(Math.max(...profile.squares)));
  const pull: number = Math.min(limits.gain, limits.braking);
  const times: number[] = [0];
  const coefficients: number[] = [];
  const cubic: Float64Array = new Float64Array(4);
  for (let cell: number = 0; cell < law.times.length - 1; ++cell) {
    const wanted: Float64Array = Float64Array.from(law.coefficients.slice(4 * cell, 4 * cell + 4));
    const begin: number = law.times[cell];
    const open: [number, number, number][] = knotSeconds(table, wanted, law.times[cell + 1] - begin)
      .map((second: number, at: number, all: readonly number[]): [number, number, number] => [second, all[at + 1], 0])
      .slice(0, -1)
      .reverse();
    for (let next = open.pop(); next !== undefined; next = open.pop()) {
      const [from, to, depth]: [number, number, number] = next;
      const ends = [from, to].map((second: number): readonly [number, number] => {
        const [place, piece] = placeAtLength(track, table, cubicValue(wanted, 0, second));
        return [place, cubicRate(wanted, 0, second) / slopeAt(track, piece, place)[0]];
      });
      writeCubicPiece(cubic, 0, to - from, ends[0][0], ends[0][1], ends[1][0], ends[1][1]);
      const part: number = trackPiece(track.knots, (ends[0][0] + ends[1][0]) / 2);
      const good: boolean = PROBES.every((share: number): boolean => {
        const second: number = share * (to - from);
        const [slope, change] = slopeAt(track, part, cubicValue(cubic, 0, second));
        const rate: number = cubicRate(cubic, 0, second);
        return (
          Math.abs(slope * rate - cubicRate(wanted, 0, from + second)) <= LENGTH_CLOSENESS * top &&
          Math.abs(slope * cubicAcceleration(cubic, 0, second) + change * rate ** 2 - cubicAcceleration(wanted, 0, from + second)) <=
            LENGTH_CLOSENESS * pull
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
      open.push([middle, to, depth + 1], [from, middle, depth + 1]);
    }
  }
  return { success: true, value: { times, coefficients, limited: law.limited } };
}
