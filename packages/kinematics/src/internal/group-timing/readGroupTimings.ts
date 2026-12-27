import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedMotion,
  IAutoMovieStagingAddress,
} from "@automovie/interface";

import { addressKey } from "../staging-reading/addressKey";

/**
 * Read when each of some groups begins and ends in a finished motion, or `null` where nothing of it happened.
 *
 * A group has no events of its own. Its ends are the instants `begin` and `end` that
 * stand directly in it. Where one is missing or was not reached, the first second of a
 * begin, an instant or an impact below the group counts, and the last second of an end,
 * an instant or an impact. Where only one end is known, both are that second.
 *
 * All passes of a cycle inside a group belong to it. The motion is read once for all groups, because
 * the path of an event names every group around it.
 *
 * @param groups The groups, each with one pass for each cycle around it.
 */
export function readGroupTimings(
  { instants, events }: Pick<IAutoMovieStagedMotion, "instants" | "events">,
  groups: readonly IAutoMovieStagingAddress[],
): readonly (IAutoMovieMotionInterval | null)[] {
  const read: readonly IRead[] = groups.map(() => ({
    first: Infinity,
    last: -Infinity,
  }));
  const numbers: ReadonlyMap<string, number> = new Map(
    groups.map((group, number) => [addressKey(group), number]),
  );
  /** The groups around an occurrence. Any number of its passes can lie outside of one. */
  const around = (
    { path, passes }: IAutoMovieStagingAddress,
  ): readonly number[] => {
    const found: number[] = [];
    for (let length: number = 1; length < path.length; ++length)
      for (
        let cycles: number = 0;
        cycles <= Math.min(length, passes.length);
        ++cycles
      ) {
        const number: number | undefined = numbers.get(
          addressKey({
            path: path.slice(0, length),
            passes: passes.slice(0, cycles),
          }),
        );
        if (number !== undefined) found.push(number);
      }
    return found;
  };

  for (const { statement, kind, second } of events) {
    if (
      kind !== "begin" &&
      kind !== "end" &&
      kind !== "instant" &&
      kind !== "impact"
    )
      continue;
    for (const number of around(statement)) {
      const own: IRead = read[number]!;
      if (kind !== "end") own.first = Math.min(own.first, second);
      if (kind !== "begin") own.last = Math.max(own.last, second);
    }
  }
  for (const { statement: { path, passes }, second } of instants) {
    const name: string | undefined = path.at(-1);
    if (second === null || (name !== "begin" && name !== "end")) continue;
    const number: number | undefined = numbers.get(
      addressKey({ path: path.slice(0, -1), passes }),
    );
    if (number !== undefined) read[number]![name] = second;
  }
  return read.map(({ begin, end, first, last }) => {
    const start: number | null = begin ?? (first < Infinity ? first : null);
    const stop: number | null = end ?? (last > -Infinity ? last : null);
    const known: number | null = start ?? stop;
    return known === null ? null : { start: known, end: stop ?? known };
  });
}

/** What the motion says about one group so far. */
interface IRead {
  /** Second of the instant `begin` that stands directly in it. */
  begin?: number;

  /** Second of the instant `end` that stands directly in it. */
  end?: number;

  /** The first second at which something below it begins or happens. */
  first: number;

  /** The last second at which something below it ends or happens. */
  last: number;
}
