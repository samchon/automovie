import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { prepareMomentKey } from "../staging-opening/prepareMomentKey";

/**
 * Read moment names in either direction during one contact pass.
 * A lookup by name extends the known prefix only up to its first occurrence.
 * A direct lookup can name a later moment without changing which occurrence wins.
 */
export function prepareTouchMoments(staging: IAutoMovieResolvedStaging): {
  readonly keyOf: (index: number) => string;
  readonly indexOf: (name: string) => number;
} {
  const keyOf = prepareMomentKey(staging);
  let first: Map<string, number> | undefined;
  let next = 0;
  return {
    keyOf,
    indexOf: (name) => {
      first ??= new Map();
      const known = first.get(name);
      if (known !== undefined) return known;
      while (next < staging.moments.length) {
        const index = next++;
        const key = keyOf(index);
        if (!first.has(key)) first.set(key, index);
        if (key === name) return index;
      }
      return -1;
    },
  };
}
