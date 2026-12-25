import type { IAutoMovieResolvedDuration } from "@automovie/interface";

import type { IReading } from "./IReading";
import { addressKey } from "./addressKey";

/**
 * All moments on which the second of a moment can depend: itself, what it was made from, and
 * what its own statement places it after.
 */
export function findSources(
  { moments, durations, bases, named }: IReading,
  moment: number,
): ReadonlySet<number> {
  const found: Set<number> = new Set([moment]);
  // A set that grows while it is walked is walked to its end.
  for (const one of found) {
    const { between, statement } = moments[one]!;
    for (
      const source of
      [bases.get(one), named.get(one), between?.from, between?.to]
    )
      if (
      source !==
      undefined
    )
      found.add(source);
    if (statement === null) continue;
    const owner: string = addressKey(statement);
    durations.forEach(
      ({ from, to, statement: by }: IAutoMovieResolvedDuration): void => {
        if (to === one && by !== null && addressKey(by) === owner)
          found.add(from);
      },
    );
  }
  return found;
}
