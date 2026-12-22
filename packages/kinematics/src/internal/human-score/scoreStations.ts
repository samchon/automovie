import { AutoMovieGeometryFilmToleranceOperations as Film } from "@automovie/geometry";

import type { IScoreClock } from "./IScoreClock";
import type { IScoreStation } from "./IScoreStation";

/**
 * The places of one wrist in a passage, in their order.
 *
 * Everything that is down together shares one place. The hand stands there from
 * the first touch until the last finger is up. Where the next key is touched before
 * that, the hand moves on while both are held, from the touch of the next key to
 * its stop. A strum is one sweep, which starts and ends clear of the strings.
 *
 * @param contacts What the hand plays.
 */
export function scoreStations(contacts: readonly IScoreClock.IContact[]): readonly IScoreStation[] {
  const downs: readonly number[] = [...new Set(contacts.map(({ down }) => down))].sort((a, b) => a - b);
  const groups = downs.map((down) => {
    const struck = contacts.filter((key) => key.down === down);
    // Of two sites under one finger the later one counts.
    const keys = new Map<IScoreClock.IContact["digit"], IScoreClock.IContact>();
    for (const key of contacts) if (key.touch <= down && down <= key.rest) {
      const other = keys.get(key.digit);
      if (!other || other.down <= key.down) keys.set(key.digit, key);
    }
    return { down, keys: [...keys.values()], strum: struck.find(({ strum }) => strum)?.strum,
      touch: Math.min(...struck.map(({ touch }) => touch)), rest: Math.max(...struck.map(({ rest }) => rest)) };
  });
  return groups.flatMap(({ down, keys, strum, touch, rest }, i): IScoreStation[] => {
    const before = groups[i - 1];
    const after = groups[i + 1];
    const station: IScoreStation = { keys, lift: 0, through: strum !== undefined,
      from: before && before.rest >= touch ? down : touch,
      to: after && after.touch <= rest ? Math.max(down, after.touch) : rest };
    if (!strum) return [station];
    // Clear of a string by what a film shows of a place and of a dent in the skin.
    const clear = (time: number): IScoreStation =>
      ({ keys, from: time, to: time, lift: Film.FILM_SITE + Film.FILM_SELF, through: false });
    return [
      ...before?.strum?.start === strum.start ? [] : [clear(strum.start)],
      station,
      ...after?.strum?.start === strum.start ? [] : [clear(strum.end)],
    ];
  });
}
