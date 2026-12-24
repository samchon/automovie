import { AutoMovieGeometryDependency as Dependency } from "@automovie/geometry";
import type { IAutoMovieMotionInterval, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsStretchOrder } from "../../services/AutoMovieKinematicsStretchOrder";
import type { IBodyReading } from "./IBodyReading";
import type { IBodyReadings } from "./IBodyReadings";
import type { IOrderedRing } from "./IOrderedRing";
import type { IPiece } from "./IPiece";
import { cutBodies } from "./cutBodies";
import { findBodyReadings } from "./findBodyReadings";
import { orderRings } from "./orderRings";
import { readsWithin } from "./readsWithin";
import { waitForContacts } from "./waitForContacts";

/**
 * Order the bodies by what they read of each other.
 *
 * Only bodies that wait for each other at different seconds are cut. Those that are always
 * solved together when they read each other stay whole and are one step.
 */
export function orderStretches(props: AutoMovieKinematicsStretchOrder.IProps): IAutoMovieStagingResult<readonly AutoMovieKinematicsStretchOrder.IStep[]> {
  const { staging: { bodies }, schedule: { seconds } } = props;
  const { readings, waits }: IBodyReadings = findBodyReadings(props);
  const lives: readonly (IAutoMovieMotionInterval | null)[] = bodies.map(({ from, to }): IAutoMovieMotionInterval | null => {
    const [start, stated] = [seconds[from]!, seconds[to]!];
    // An end that never comes is that of the staging, and a begin that never comes is no life.
    const end: number = Number.isNaN(stated) ? seconds[1]! : stated;
    return start <= end ? { start, end } : null;
  });
  const labels: readonly number[] = labelBodies();
  const awaited: readonly IBodyReading[] = waits.flatMap(({ from, to, goers }): readonly IBodyReading[] =>
    goers.map(({ reader, body }): IBodyReading => ({ reader, body, from, to, closed: false, at: to, mutual: false })));
  const apart: ReadonlySet<number> = new Set<number>([...readings, ...awaited]
    .filter(({ reader, body, mutual }): boolean => mutual === false && labels[reader] === labels[body]).map(({ reader }): number => labels[reader]!));
  const pieces: readonly IPiece[] = cutBodies(lives, [...readings, ...awaited].filter(isInner))
    .flatMap((ends, body: number): readonly IPiece[] => ends.map((end: number, index: number): IPiece => ({
      body, start: index === 0 ? lives[body]!.start : ends[index - 1]!, end, isFirst: index === 0,
    })))
    .sort((a, b): number => a.start - b.start || a.body - b.body || a.end - b.end);
  const needs: readonly Set<number>[] = findNeeds();
  waitForContacts(pieces, needs, waits);
  const moments: ReadonlyMap<number, number> = firstMoments();
  return {
    success: true,
    value: orderRings(needs.map((all): readonly number[] => Array.from(all))).map(({ members, after }: IOrderedRing): AutoMovieKinematicsStretchOrder.IStep => ({
      stretches: members.map((member: number) => stretchOf(pieces[member]!)), after: Int32Array.from(after),
    })),
  };

  /** Give bodies that wait for each other, at once or through others, the same number. */
  function labelBodies(): readonly number[] {
    const rows: readonly Set<number>[] = bodies.map((): Set<number> => new Set<number>());
    for (const { reader, body } of [...readings, ...waits.flatMap(({ goers }) => goers)]) rows[reader]!.add(body);
    for (const { goers, behind } of waits) for (const { body } of behind) for (const { reader } of goers) rows[body]!.add(reader);
    return Dependency.couple(rows.map((all): readonly number[] => Array.from(all)));
  }

  /** Whether a reading is one between bodies that have to be cut. */
  function isInner({ reader, body }: IBodyReading): boolean {
    return labels[reader] === labels[body] && apart.has(labels[reader]!);
  }

  function findNeeds(): readonly Set<number>[] {
    const own: readonly number[][] = bodies.map((): number[] => []);
    pieces.forEach(({ body }, piece: number): void => {
      own[body]!.push(piece);
    });
    const all: readonly Set<number>[] = pieces.map((): Set<number> => new Set<number>());
    for (const list of own) list.slice(1).forEach((piece: number, index: number) => all[piece]!.add(list[index]!));
    for (const reading of readings) for (const piece of own[reading.reader]!) {
      const { start, end, isFirst } = pieces[piece]!;
      const second: number | null = readsWithin(reading, start, end, isFirst);
      if (second === null) continue;
      const read: number | undefined = own[reading.body]!.find((one: number): boolean => {
        const other: IPiece = pieces[one]!;
        return (other.start < second || (other.isFirst && other.start === second)) && second <= other.end;
      });
      // A body that begins where this piece ends stands there as declared.
      if (read !== undefined && (isInner(reading) === false || pieces[read]!.end <= end)) all[piece]!.add(read);
    }
    return all;
  }

  /** The first moment at each second. */
  function firstMoments(): ReadonlyMap<number, number> {
    const found: Map<number, number> = new Map<number, number>();
    seconds.forEach((second: number, moment: number): void => {
      if (found.has(second) === false) found.set(second, moment);
    });
    return found;
  }

  function stretchOf({ body, start, end, isFirst }: IPiece): AutoMovieKinematicsStretchOrder.IStretch {
    const { from, to } = bodies[body]!;
    return { body, from: isFirst ? from : moments.get(start)!, to: seconds[to] === end ? to : moments.get(end)! };
  }
}
