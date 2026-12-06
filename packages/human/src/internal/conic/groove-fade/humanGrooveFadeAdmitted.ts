import type { AutoMovieHumanGrooveFade } from "../../../generation/AutoMovieHumanGrooveFade";
import { humanGrooveFadeAdmit } from "./humanGrooveFadeAdmit";

/**
 * Whether a groove's two flank arcs are conics: its tangent lines meet between its anchors.
 *
 * @param groove The groove.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The inflection's tangent, turned by `turn` from lines `depth / 2` either side of it, reaches them `depth / (2 tan turn)` along the median's direction, which lies inside the half flank's `half / 2` exactly when `depth < half tan(turn)`.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One inequality.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No margin is added: the section model's own admission holds its margin.
 * @evidence contracts/development/common.md#meaningful-documentation States the inequality's geometry.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure predicate coordinates no shared work.
 * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Owns nothing.
 */
export function humanGrooveFadeAdmitted(groove: AutoMovieHumanGrooveFade.IGroove): boolean {
  humanGrooveFadeAdmit(groove);
  return groove.depth < groove.half * Math.tan(groove.turn);
}
