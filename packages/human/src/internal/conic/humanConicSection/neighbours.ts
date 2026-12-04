import type { AutoMovieVector2Tuple, IAutoMovieHumanConicSection } from "@automovie/interface";

import { around } from "./around";

export function neighbours(
  k: number,
  done: readonly (AutoMovieVector2Tuple | null)[],
): IAutoMovieHumanConicSection.NeighboursResult {
  const K: number = done.length;
  function resolved(j: number): boolean {
    return done[j] !== null;
  }
  return [
    around((k + K - 1) % K, K, -1, resolved, "neighbours"),
    around((k + 1) % K, K, 1, resolved, "neighbours"),
  ];
}
