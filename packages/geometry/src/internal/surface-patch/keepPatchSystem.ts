import type { IPatchSystem } from "./IPatchSystem";
import type { IPatchTerm } from "./IPatchTerm";
import { preparePatchSystem } from "./preparePatchSystem";

/**
 * Keep the last prepared elimination. While a patch settles on one mesh its
 * matrices join the same unknowns in every step, and only their values change.
 *
 * @returns Reader of the elimination for these matrices, prepared anew only
 * where the last one lacks an entry.
 */
export function keepPatchSystem(): (
  terms: readonly IPatchTerm[],
  places: ArrayLike<number>,
) => IPatchSystem {
  let kept: IPatchSystem | null = null;
  return (terms, places) => {
    if (kept === null || !kept.covers(terms))
      kept = preparePatchSystem(terms, places);
    return kept;
  };
}
