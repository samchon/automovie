import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IBodyReading } from "./IBodyReading";
import { readsWithin } from "./readsWithin";

/**
 * Cut the time of each body so that nothing waits for a piece that ends later than itself.
 *
 * A body is cut where a reading of it ends, and at each cut of the body that reads it. One
 * that reads only behind a second is cut there, because what comes before does not wait.
 * Every cut is the second of some reading or of an end of a body, so this comes to an end.
 *
 * @param lives The time in which each body exists, `null` for one that never does.
 * @param readings Readings between bodies that would otherwise wait for each other.
 * @returns The ends of the pieces of each body, in order of time.
 */
export function cutBodies(
  lives: readonly (IAutoMovieMotionInterval | null)[],
  readings: readonly IBodyReading[],
): readonly (readonly number[])[] {
  const cuts: readonly Set<number>[] = lives.map(
    (life): Set<number> => new Set<number>(life === null ? [] : [life.end]),
  );
  const byReader: readonly IBodyReading[][] = lives.map(
    (): IBodyReading[] => [],
  );
  for (const reading of readings) byReader[reading.reader]!.push(reading);
  const waiting: (readonly [body: number, second: number])[] = lives.flatMap(
    (life, body: number) => (life === null ? [] : [[body, life.end] as const]),
  );
  for (const { reader, body, from, to, closed, at } of readings) {
    if (closed === false) cut(reader, from);
    cut(body, at ?? to);
  }
  do {
    spread();
  } while (cutFirsts());
  return cuts.map(ordered);

  function cut(body: number, second: number): boolean {
    const life: IAutoMovieMotionInterval | null = lives[body]!;
    if (
      life === null ||
      second <= life.start ||
      second >= life.end ||
      cuts[body]!.has(second)
    )
      return false;
    cuts[body]!.add(second);
    waiting.push([body, second]);
    return true;
  }

  /** Hand each cut of a body on to those that it reads at this second. */
  function spread(): void {
    while (waiting.length > 0) {
      const [reader, second] = waiting.pop()!;
      for (const { body, from, to, closed, at } of byReader[reader]!)
        if (
          at === null &&
          second <= to &&
          (second > from ||
          (closed &&
          second === from))
        )
          cut(body, second);
    }
  }

  /** A body that is read at its own begin gives this pose with its first piece, so that must not end later. */
  function cutFirsts(): boolean {
    let isCut: boolean = false;
    for (const reading of readings) {
      const [life, own] = [lives[reading.body]!, lives[reading.reader]!];
      if (life === null || own === null) continue;
      ordered(cuts[reading.reader]!).forEach(
        (end: number, index: number, all: readonly number[]): void => {
          const second: number | null = readsWithin(
            reading,
            index === 0 ? own.start : all[index - 1]!,
            end,
            index === 0,
          );
          if (second === life.start && cut(reading.body, end)) isCut = true;
        },
      );
    }
    return isCut;
  }

  function ordered(seconds: ReadonlySet<number>): readonly number[] {
    return Array.from(seconds).sort((a: number, b: number): number => a - b);
  }
}
