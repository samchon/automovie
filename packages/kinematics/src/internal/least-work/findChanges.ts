import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IBodyChanges } from "./IBodyChanges";
import { curveChanges } from "./curveChanges";

/**
 * Compare two movements of the same bodies, curve by curve.
 *
 * Only what both know of a body at the same seconds is compared. Where one of them has no curves for
 * it, or states them in another frame, it moves otherwise altogether.
 *
 * @param count Number of the bodies.
 * @param holds Whether the relation with a number says the same for both. Absent, all do.
 */
export function findChanges(
  before: readonly IAutoMovieResolvedPieces[],
  now: readonly IAutoMovieResolvedPieces[],
  count: number,
  holds: (relation: number) => boolean = () => true,
): readonly IBodyChanges[] {
  const [old, next]: readonly IAutoMovieResolvedPieces[][][] = [before, now].map(
    (pieces) => {
      const own: IAutoMovieResolvedPieces[][] = Array.from(
        { length: count },
        () => [],
      );
      for (const one of pieces) own[one.body]!.push(one);
      return own;
    },
  );
  return Array.from({ length: count }, (_, body: number): IBodyChanges => {
    const root: IAutoMovieMotionInterval[] = [];
    const coordinates: IAutoMovieMotionInterval[][] = Array.from(
      { length: Math.max(0, ...[...old![body]!, ...next![body]!].map((
        { still },
      ): number => still.length)) },
      () => [],
    );
    for (const { interval, was, is } of meet(old![body]!, next![body]!)) {
      if (
        was === null || is === null || was.holder !== is.holder || (is.holder >= 0 && !holds(is.holder)) || !partsAlike(was, is)
      ) {
        for (const list of [root, ...coordinates]) list.push(interval);
        continue;
      }
      if (was === is) continue;
      const add = (
        list: IAutoMovieMotionInterval[],
        a: IAutoMovieStagedCurve | null,
        b: IAutoMovieStagedCurve | null,
      ): void => {
        for (const { start, end } of curveChanges(a, b, interval))
          if (
            (start < interval.end && end > interval.start) || interval.start === interval.end
          )
            list.push({ start: Math.max(start, interval.start), end: Math.min(end, interval.end) });
      };
      add(root, was.place, is.place);
      add(root, was.attitude, is.attitude);
      // A link that came off moves by curves of its own.
      for (const [slot, { place, attitude }] of (is.parted ?? []).entries()) {
        add(root, was.parted![slot]!.place, place);
        add(root, was.parted![slot]!.attitude, attitude);
      }
      for (const [slot, list] of coordinates.entries()) {
        const [a, b] = [was.coordinates[slot] ?? null, is.coordinates[slot] ?? null];
        if (a !== null || b !== null) add(list, a, b);
        else if (!Object.is(was.still[slot], is.still[slot]))
          list.push(interval);
      }
    }
    return { root, coordinates };
  });
}

/** A time over which each movement has one piece of a body, or none. */
interface IMeeting {
  readonly interval: IAutoMovieMotionInterval;
  readonly was: IAutoMovieResolvedPieces | null;
  readonly is: IAutoMovieResolvedPieces | null;
}

/** Cut the time where a piece of either movement begins or ends. */
function meet(
  old: readonly IAutoMovieResolvedPieces[],
  next: readonly IAutoMovieResolvedPieces[],
): readonly IMeeting[] {
  if (old.length === next.length && old.every((
    { interval: { start, end } },
    index: number,
  ): boolean =>
    start === next[index]!.interval.start && end === next[index]!.interval.end))
    return next.map((is: IAutoMovieResolvedPieces, index: number): IMeeting => ({ interval: is.interval, was: old[index]!, is }));
  const all: readonly IAutoMovieResolvedPieces[] = [...old, ...next];
  const seconds: readonly number[] = [...new Set(all.flatMap((
    { interval: { start, end } },
  ) => [start, end]))].sort(
    (a, b) => a - b,
  );
  return [
    ...seconds.slice(1).flatMap((
      end: number,
      index: number,
    ): readonly IMeeting[] => {
      const start: number = seconds[index]!;
      const [was, is] = [old, next].map((pieces) =>
        pieces.filter(({ interval }): boolean => interval.start <= start && end <= interval.end));
      // Of several pieces over one time each has its say, so they are the same only one by one.
      return Array.from({ length: Math.max(was!.length, is!.length) }, (
        _,
        slot: number,
      ): IMeeting =>
        ({ interval: { start, end }, was: was![slot] ?? null, is: is![slot] ?? null }));
    }),
    // One second alone lies between no two borders.
    ...all.filter(({ interval }): boolean => interval.start === interval.end)
      .map(({ interval }): IMeeting => ({ interval, was: null, is: null })),
  ];
}

/** Whether the same links have come off. */
function partsAlike(
  { parted: a = [] }: IAutoMovieResolvedPieces,
  { parted: b = [] }: IAutoMovieResolvedPieces,
): boolean {
  return a.length === b.length &&
    a.every(({ link }, slot: number): boolean => link === b[slot]!.link);
}
