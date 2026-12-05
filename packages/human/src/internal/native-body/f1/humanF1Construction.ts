import type { IAutoMovieHumanF1, IAutoMovieHumanF1Placement } from "@automovie/interface";

import { HUMAN_F1_LAYER_MM } from "./HUMAN_F1_LAYER_MM";
import { humanF1Assemble } from "./humanF1Assemble";
import { humanF1ConstructionFrom } from "./humanF1ConstructionFrom";

/**
 * Declare the sewn body.
 *
 * @param layer Station spacing of each family's layers and derived outlines,
 *   mm.
 * @param pose The pose the families are placed at (`assemble`); absent, the
 *   reference pose.
 * @evidence contracts/development/implementation.md#principled-implementation Resolves the requested pose once and delegates all coupled consumers to constructionFrom with that assembly.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure Retains the existing public layer/pose call shape as one delegation.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A supplied pose is always passed to assemble; resolved input has its own entry point rather than an ignored-pose combination.
 * @evidence contracts/development/common.md#meaningful-documentation States physical layer spacing and pose default.
 * @evidence contracts/development/implementation.md#efficient-algorithms Adds constant delegation to assemble and constructionFrom's documented work.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work One assembly serves the complete tree and returned source map.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returned records borrow that assembly's immutable source inputs for reader lifetime; the wrapper retains no additional cache or handle.
 */
export function humanF1Construction(
  layer: number = HUMAN_F1_LAYER_MM,
  pose?: IAutoMovieHumanF1Placement.IPose,
): IAutoMovieHumanF1.IConstruction {
  return humanF1ConstructionFrom(humanF1Assemble(pose), layer);
}
