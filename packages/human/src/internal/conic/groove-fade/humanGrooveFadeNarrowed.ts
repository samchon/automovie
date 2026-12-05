import type { AutoMovieHumanGrooveFade } from "../../../generation/AutoMovieHumanGrooveFade";
import { humanGrooveFadeAdmit } from "./humanGrooveFadeAdmit";

/**
 * The groove at a width share: its half width by `q`, its depth by `q^2`, its turn by `q`.
 *
 * @param groove The groove at its full form.
 * @param q The width share, in (0, 1].
 *
 * @evidence contracts/development/implementation.md#principled-implementation A narrower groove of the same form is the same curve scaled across by `q`; a flank's depth goes with the square of its width at a given bend, and its turn with the width. Premise: the full groove is admitted.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure Three products.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A share outside (0, 1] and a groove without a form are refused.
 * @evidence contracts/development/common.md#meaningful-documentation States the units and what each number goes with.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure map coordinates no shared work.
 * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Returns one record.
 */
export function humanGrooveFadeNarrowed(groove: AutoMovieHumanGrooveFade.IGroove, q: number): AutoMovieHumanGrooveFade.IGroove {
  humanGrooveFadeAdmit(groove);
  if (q <= 0 || q > 1) throw new Error("groove fade: a width share lies in (0, 1]");
  return {
    half: groove.half * q,
    depth: groove.depth * q * q,
    turn: groove.turn * q,
  };
}
