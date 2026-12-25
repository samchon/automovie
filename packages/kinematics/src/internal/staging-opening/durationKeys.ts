import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { addressKey } from "../staging-reading/addressKey";

/**
 * Name every declared duration of a staging so that another reading of it has the same name.
 *
 * It is named by what asks for it and by its two moments. Several of one kind follow the text and
 * are counted.
 *
 * @param moments The names of the moments, by `momentKeys`.
 */
export function durationKeys(
  { durations }: Pick<IAutoMovieResolvedStaging, "durations">,
  moments: readonly string[],
): readonly string[] {
  const counts: Map<string, number> = new Map();
  return durations.map(({ statement, limit, from, to }) => {
    const key: string = JSON.stringify([
      addressKey(statement),
      limit,
      moments[from],
      moments[to],
    ]);
    const count: number = counts.get(key) ?? 0;
    counts.set(key, count + 1);
    return `${key}${count}`;
  });
}
