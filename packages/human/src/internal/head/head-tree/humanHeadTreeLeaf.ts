import type {
  IAutoMovieConstructionSource,
  IAutoMovieViewPart,
} from "@automovie/interface";

/**
 * Bind this exact evaluated-mm source through the realization context.
 */
export function humanHeadTreeLeaf(
  part: IAutoMovieViewPart,
): IAutoMovieConstructionSource {
  return { type: "source", name: part.name, source: part.name };
}
