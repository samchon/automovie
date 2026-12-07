import type {
  IAutoMovieConstructionSource,
  IAutoMovieViewPart,
} from "@automovie/interface";

/**
 * Bind this exact evaluated-mm source through the realization context.
 *
 * @evidence contracts/common.md#principled-implementation The explicit key selects the caller's original part with its actual scalar and frame owners, including source callbacks.
 * @evidence contracts/common.md#clear-and-simple-design One closed leaf replaces no geometry and needs one call-owned map entry.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Does not sample, serialize, rescale, clone or globally register a source.
 * @evidence contracts/common.md#meaningful-documentation States evaluated-mm input and the required realization context.
 * @evidence contracts/performance.md#efficient-algorithms Builds a fixed three-field leaf in constant work.
 * @evidence contracts/performance.md#reuse-equivalent-work Raw lofts and realization reuse the same supplied part.
 * @evidence contracts/performance.md#bound-retention-and-release-resources The leaf owns strings only; its caller owns the map and source lifetime.
 */
export function humanHeadTreeLeaf(part: IAutoMovieViewPart): IAutoMovieConstructionSource {
  return { type: "source", name: part.name, source: part.name };
}
