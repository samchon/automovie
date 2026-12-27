import { AutoMovieGeometryDependency as Dependency } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsStretchOrder } from "../../services/AutoMovieKinematicsStretchOrder";
import type { IBodyReading } from "./IBodyReading";
import type { IBodyReadings } from "./IBodyReadings";
import type { IOrderedRing } from "./IOrderedRing";
import type { IPiece } from "./IPiece";
import { cutBodies } from "./cutBodies";
import { findBodyReadings } from "./findBodyReadings";
import { orderRings } from "./orderRings";
import type { prepareSets } from "./prepareSets";
import { readsWithin } from "./readsWithin";
import { waitForContacts } from "./waitForContacts";

/**
 * Order the bodies by what they read of each other.
 *
 * Only bodies that wait for each other at different seconds are cut. Those that are always
 * solved together when they read each other stay whole and are one step.
 *
 * @param sets Who needs whom under any set of statements of this staging.
 */
export function orderStretches(
  props: AutoMovieKinematicsStretchOrder.IProps,
  sets: ReturnType<typeof prepareSets>,
): IAutoMovieStagingResult<readonly AutoMovieKinematicsStretchOrder.IStep[]> {
  const { staging: { bodies }, schedule: { seconds }, begin, requests = [] } = props;
  const first: number = begin === undefined
    ? Number.NEGATIVE_INFINITY
    : seconds[begin]!;
  const found: IBodyReadings = findBodyReadings(props, sets);
  const { waits }: IBodyReadings = found;
  // Behind the bodies stand the requests, which are ordered in the same way.
  const movers: readonly Pick<AutoMovieKinematicsStretchOrder.IRun, "from" | "to">[] = [
    ...bodies,
    ...requests,
  ];
  const isNew: readonly boolean[] = movers.map(
    ({ from }): boolean => seconds[from]! >= first,
  );
  const lives: readonly (IAutoMovieMotionInterval | null)[] = movers.map((
    { from, to },
    mover: number,
  ): IAutoMovieMotionInterval | null => {
    const [declared, stated] = [seconds[from]!, seconds[to]!];
    // An end that never comes is that of the staging, and a begin that never comes is no life.
    const end: number = stated < Infinity ? stated : seconds[1]!;
    if (isNew[mover]) return declared <= end ? { start: declared, end } : null;
    return declared < first && first < end ? { start: first, end } : null;
  });
  const readings: readonly IBodyReading[] = found.readings.flatMap(leftOf);
  const labels: readonly number[] = labelBodies();
  const awaited: readonly IBodyReading[] = waits.flatMap(
    ({ from, to, goers }): readonly IBodyReading[] =>
      goers.flatMap(({ reader, body }) =>
        leftOf({ reader, body, from, to, closed: false, at: to, mutual: false }),
      ),
  );
  const apart: ReadonlySet<number> = new Set<number>([...readings, ...awaited]
    .filter(({ reader, body, mutual }): boolean => mutual === false && labels[reader] === labels[body]).map((
      { reader },
    ): number => labels[reader]!));
  const pieces: readonly IPiece[] = cutBodies(lives, [...readings, ...awaited].filter(isInner))
    .flatMap((ends, body: number): readonly IPiece[] => ends.map((
      end: number,
      index: number,
    ): IPiece => ({
      body, start: index === 0 ? lives[body]!.start : ends[index - 1]!, end, isFirst: index === 0 && isNew[body]!,
    })))
    .sort((a, b): number => a.start - b.start || a.body - b.body || a.end - b.end);
  const needs: readonly Set<number>[] = findNeeds();
  waitForContacts(pieces, needs, waits);
  const moments: ReadonlyMap<number, number> = firstMoments();
  return {
    success: true,
    value: orderRings(needs.map((all): readonly number[] => Array.from(all))).map(
      (
        { members, after }: IOrderedRing,
      ): AutoMovieKinematicsStretchOrder.IStep => ({
        stretches: members.flatMap((member: number) => {
          const { body, ...rest }: IPiece = pieces[member]!;
          return body < bodies.length
            ? [{ body, ...momentsOf({ body, ...rest }) }]
            : [];
        }),
        runs: members.flatMap((member: number) => {
          const one: IPiece = pieces[member]!;
          return one.body < bodies.length
            ? []
            : [{ request: one.body - bodies.length, ...momentsOf(one) }];
        }),
        after: Int32Array.from(after),
      }),
    ),
  };

  /**
   * What is left of a reading behind the begin. The state there of a body that has moved
   * before is given. One that is new gives its own with its first piece, and only a reader
   * that is new as well asks for it at that second itself.
   */
  function leftOf(reading: IBodyReading): readonly IBodyReading[] {
    const { reader, body, from, to, at } = reading;
    const areNew: boolean = isNew[reader]! && isNew[body]!;
    if (from > first || (from === first && areNew)) return [reading];
    if (to < first || (to === first && areNew === false)) return [];
    if (at !== null && (at < first ||
      (at === first &&
      isNew[body] === false)))
      return [];
    return [{ ...reading, from: first, closed: areNew }];
  }

  /** Give bodies that wait for each other, at once or through others, the same number. */
  function labelBodies(): readonly number[] {
    const rows: readonly Set<number>[] = movers.map(
      (): Set<number> => new Set<number>(),
    );
    for (
      const { reader, body } of
      [...readings, ...waits.flatMap(({ goers }) => goers)]
    )
      rows[reader]!.add(body);
    for (const { goers, behind } of waits)
      for (const { body } of behind)
      for (
      const { reader } of
      goers
    )
      rows[body]!.add(reader);
    return Dependency.couple(
      rows.map((all): readonly number[] => Array.from(all)),
    );
  }

  /** Whether a reading is one between bodies that have to be cut. */
  function isInner({ reader, body }: IBodyReading): boolean {
    return labels[reader] === labels[body] && apart.has(labels[reader]!);
  }

  function findNeeds(): readonly Set<number>[] {
    const own: readonly number[][] = movers.map((): number[] => []);
    pieces.forEach(({ body }, piece: number): void => {
      own[body]!.push(piece);
    });
    const all: readonly Set<number>[] = pieces.map(
      (): Set<number> => new Set<number>(),
    );
    for (const list of own)
      list.slice(1).forEach((
      piece: number,
      index: number,
    ) => all[piece]!.add(list[index]!));
    for (const reading of readings) for (const piece of own[reading.reader]!) {
      const { start, end, isFirst } = pieces[piece]!;
      const second: number | null = readsWithin(reading, start, end, isFirst);
      if (second === null) continue;
      const read: number | undefined = own[reading.body]!.find((
        one: number,
      ): boolean => {
        const other: IPiece = pieces[one]!;
        return (other.start < second || (other.isFirst && other.start === second)) && second <= other.end;
      });
      // A body that begins where this piece ends stands there as declared.
      if (
        read !== undefined &&
        (isInner(reading) === false ||
        pieces[read]!.end <= end)
      )
        all[piece]!.add(read);
    }
    return all;
  }

  /** The first moment at each second, and at the begin the one that was named. */
  function firstMoments(): ReadonlyMap<number, number> {
    const all: Map<number, number> = new Map<number, number>(
      begin === undefined ? [] : [[first, begin]],
    );
    seconds.forEach((second: number, moment: number): void => {
      if (all.has(second) === false) all.set(second, moment);
    });
    return all;
  }

  function momentsOf(
    { body, start, end, isFirst }: IPiece,
  ): Pick<AutoMovieKinematicsStretchOrder.IStretch, "from" | "to"> {
    const { from, to } = movers[body]!;
    return {
      from: isFirst ? from : moments.get(start)!,
      to: seconds[to] === end ? to : moments.get(end)!,
    };
  }
}
