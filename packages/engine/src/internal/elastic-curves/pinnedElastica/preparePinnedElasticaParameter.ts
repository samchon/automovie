import { pinnedElasticaChord } from "./pinnedElasticaChord";
import { PINNED_ELASTICA_HIGHEST } from "./PINNED_ELASTICA_HIGHEST";
import { PINNED_ELASTICA_TOLERANCE } from "./PINNED_ELASTICA_TOLERANCE";
import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";

/**
 * Prepare the parameter of the shape whose chord is a share of its arc, by a
 * bracketed root (`bracketedRoot`) of `pinnedElasticaChord(m) - ratio` over `[0, PINNED_ELASTICA_HIGHEST]`:
 * the share falls monotonically from 1 as `m` grows.
 * Returns: A reader of `m` for the chord's share of the arc, `d / L`; 0 for a
 * share of 1 or more, the straight rod. It throws for a share no shape up to
 * `PINNED_ELASTICA_HIGHEST` shortens to.
 */
export function preparePinnedElasticaParameter(): (ratio: number) => number {
  const low: number = pinnedElasticaChord(PINNED_ELASTICA_HIGHEST);
  return (ratio: number): number => {
    if (ratio >= 1) return 0;
    if (ratio <= low)
      throw new Error(
        `an elastica's chord shortens to ${low} of its arc at most, not ${ratio}`,
      );
    return AutoMovieEngineMath.bracketedRoot(
      (m: number): number => pinnedElasticaChord(m) - ratio,
      0,
      PINNED_ELASTICA_HIGHEST,
      PINNED_ELASTICA_TOLERANCE,
    );
  };
}
