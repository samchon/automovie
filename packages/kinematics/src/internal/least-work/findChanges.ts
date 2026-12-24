import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import type { IBodyChanges } from "./IBodyChanges";
import { curveChanges } from "./curveChanges";

/**
 * Compare two movements of the same bodies, curve by curve.
 *
 * A body whose curves are stated in other frames or over other times moves otherwise over
 * all of them.
 *
 * @param count Number of the bodies.
 */
export function findChanges(
  before: readonly IAutoMovieResolvedPieces[],
  now: readonly IAutoMovieResolvedPieces[],
  count: number,
): readonly IBodyChanges[] {
  return Array.from({ length: count }, (_, body: number): IBodyChanges => {
    const old: readonly IAutoMovieResolvedPieces[] = before.filter((
      one,
    ): boolean => one.body === body);
    const next: readonly IAutoMovieResolvedPieces[] = now.filter((
      one,
    ): boolean => one.body === body);
    const all: readonly IAutoMovieResolvedPieces[] = [...old, ...next];
    const slots: readonly number[] = Array.from({ length: Math.max(0, ...all.map((
      { still },
    ): number => still.length)) }, (
      _,
      slot: number,
    ): number => slot);
    const alike: boolean = old.length === next.length && old.every((
      { holder, interval: { start, end } },
      index: number,
    ): boolean => {
      const { holder: held, interval }: IAutoMovieResolvedPieces = next[index]!;
      return held === holder && interval.start === start && interval.end === end;
    });
    if (!alike) {
      const whole: readonly IAutoMovieMotionInterval[] = [{
        start: Math.min(...all.map(({ interval }): number => interval.start)), end: Math.max(...all.map((
          { interval },
        ): number => interval.end)),
      }];
      return { root: whole, coordinates: slots.map(() => whole) };
    }
    return {
      root: next.flatMap((
        { place, attitude, interval },
        index: number,
      ): readonly IAutoMovieMotionInterval[] => [
        ...curveChanges(old[index]!.place, place, interval), ...curveChanges(old[index]!.attitude, attitude, interval),
      ]),
      coordinates: slots.map((
        slot: number,
      ): readonly IAutoMovieMotionInterval[] => next.flatMap((
        { coordinates, still, interval },
        index: number,
      ) => {
        const { coordinates: curves, still: rested }: IAutoMovieResolvedPieces = old[index]!;
        const [was, is] = [curves[slot] ?? null, coordinates[slot] ?? null];
        if (was === null && is === null)
          return Object.is(rested[slot], still[slot]) ? [] : [interval];
        return curveChanges(was, is, interval);
      })),
    };
  });
}
