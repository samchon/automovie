import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanConicSection,
} from "@automovie/interface";

import { humanConicSectionAround } from "./humanConicSectionAround";

/** The nearest resolved anchors before and after anchor `k`, each direction reading every anchor at most once; throws when none is resolved. */
export function humanConicSectionNeighbours(
  k: number,
  done: readonly (AutoMovieVector2Tuple | null)[],
): IAutoMovieHumanConicSection.NeighboursResult {
  const K: number = done.length;
  function resolved(j: number): boolean {
    return done[j] !== null;
  }
  return [
    humanConicSectionAround((k + K - 1) % K, K, -1, resolved, "neighbours"),
    humanConicSectionAround((k + 1) % K, K, 1, resolved, "neighbours"),
  ];
}
