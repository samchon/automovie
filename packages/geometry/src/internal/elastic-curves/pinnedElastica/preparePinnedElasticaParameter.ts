import { bracketedNewton } from "../../numeric-search/bracketedSearch/bracketedNewton";
import { PINNED_ELASTICA_HIGHEST } from "./PINNED_ELASTICA_HIGHEST";
import { PINNED_ELASTICA_TOLERANCE } from "./PINNED_ELASTICA_TOLERANCE";
import { pinnedElasticaChord } from "./pinnedElasticaChord";
import { pinnedElasticaChordAndSlope } from "./pinnedElasticaChordAndSlope";

const CHORD_ROUNDING: number = 8 * Number.EPSILON;

/**
 * Prepare the parameter of the shape whose chord is a share of its arc, by a
 * bracketed Newton search (`bracketedNewton`) of `pinnedElasticaChord(m) - ratio`
 * over `[0, PINNED_ELASTICA_HIGHEST]`: the share falls strictly monotonically
 * and concavely from 1 as `m` grows (`d/L < 1 - m` on `(0, 1)`).
 * Returns: A reader of `m` for the chord's share of the arc, `d / L`; 0 for a
 * share of 1 or more, the straight rod. It throws for a share no shape up to
 * `PINNED_ELASTICA_HIGHEST` shortens to.
 */
export function preparePinnedElasticaParameter(): (ratio: number) => number {
  const low: number = pinnedElasticaChord(PINNED_ELASTICA_HIGHEST);
  return (ratio: number): number => {
    if (ratio >= 1) return 0;
    if (!(ratio > low))
      throw new Error(
        `an elastica's chord shortens to ${low} of its arc at most, not ${ratio}`,
      );
    // Strict concavity (f(0) = 1, f'(0) = -1, f'' < 0) implies f(m) < 1 - m,
    // so m < 1 - ratio for positive ratios (padded for binary64 rounding).
    // Conversely, pinnedElasticaChord(0.8) > 0.044 > 0, so ratio <= 0 implies m > 0.8.
    const bracketLow: number = ratio <= 0 ? 0.8 : 0;
    const high: number =
      ratio > 0
        ? Math.min(PINNED_ELASTICA_HIGHEST, (1 - ratio) * (1 + 1e-12) + 1e-12)
        : PINNED_ELASTICA_HIGHEST;
    return bracketedNewton(
      (m: number) => {
        const { chord, slope } = pinnedElasticaChordAndSlope(m);
        return {
          value: chord - ratio,
          slope,
          noise: CHORD_ROUNDING,
        };
      },
      bracketLow,
      high,
      false,
      // A fixed parameter interval loses relative precision as m tends
      // to zero, where hinge curvature is proportional to sqrt(m).
      // For negative chords the slope is unbounded near the other end.
      ratio > 0 ? PINNED_ELASTICA_TOLERANCE * (1 - ratio) : 0,
    );
  };
}
