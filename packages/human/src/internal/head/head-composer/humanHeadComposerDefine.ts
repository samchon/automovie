import type {
  IAutoMovieHumanEar,
  IAutoMovieHumanHeadComposer,
  IAutoMovieHumanPair,
} from "@automovie/interface";

import { humanHeadOriginalSourcesCreate } from "../head-original-sources/humanHeadOriginalSourcesCreate";

/**
 * Author actual regional originals and collect every Dome before lofting.
 *
 * @evidence contracts/common.md#principled-implementation Each original builder receives the same canonical mass and actual outer-parent sources; all Dome outcomes use the one regional attempt owner.
 * @evidence contracts/common.md#clear-and-simple-design One original-definition stage supplies both source-only inspection and complete composition.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Failed sources remain explicit attempts and produce no substitute geometry or successful head tree.
 * @evidence contracts/common.md#meaningful-documentation The returned source context contains actual mm inputs, and its valid siblings do not override failed premises.
 * @evidence contracts/performance.md#efficient-algorithms Each regional source is authored once; this stage creates no regional loft, Boolean or whole figure.
 * @evidence contracts/performance.md#reuse-equivalent-work The complete composer borrows this identical part list and source map, including all original callback dependencies.
 * @evidence contracts/performance.md#bound-retention-and-release-resources The caller owns the definitions, context and attempt records; no global source registry is introduced.
 */
export function humanHeadComposerDefine(
  base: IAutoMovieHumanHeadComposer.IBase,
  ears: IAutoMovieHumanPair<IAutoMovieHumanEar>,
  places?: IAutoMovieHumanHeadComposer.IPlaces,
): IAutoMovieHumanHeadComposer.IDefinition {
  return humanHeadOriginalSourcesCreate(
    base,
    ears,
    places,
  ).request();
}
