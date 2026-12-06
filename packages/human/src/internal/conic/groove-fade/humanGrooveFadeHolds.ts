import type { AutoMovieHumanGrooveFade } from "../../../generation/AutoMovieHumanGrooveFade";
import { humanGrooveFadeAdmit } from "./humanGrooveFadeAdmit";

/**
 * Whether a groove stays admitted at every width share down to nothing.
 *
 * @param groove The groove at its full form.
 *
 * @evidence contracts/development/implementation.md#principled-implementation At share `q` the condition is `depth q < half tan(turn q)`; `tan x >= x` on `[0, pi / 2)`, so `depth <= half turn` gives it for every `q`, and as `q` goes to nothing the condition tends to `depth < half turn`, so the bound is also needed.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One inequality.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts The bound is the limit's own, not a tuned margin.
 * @evidence contracts/development/common.md#meaningful-documentation States why the bound is sufficient and needed.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure predicate coordinates no shared work.
 * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Owns nothing.
 */
export function humanGrooveFadeHolds(groove: AutoMovieHumanGrooveFade.IGroove): boolean {
  humanGrooveFadeAdmit(groove);
  return groove.depth <= groove.half * groove.turn;
}
