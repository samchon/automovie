import type { IAutoMovieModelShapeTube } from "@automovie/interface";

/**
 * Flat faces over a part of the circle, at least one.
 *
 * The shells of one piece take the same turn for each face, so that those that
 * cover different parts of the circle meet in one surface.
 *
 * @param facet Turn of one flat face, degrees.
 * @param arc The part of the circle; all of it when `null`.
 */
export function armourFacets(
  facet: number,
  arc: IAutoMovieModelShapeTube.IArc | null,
): number {
  const turn: number = arc === null ? 360 : arc.to - arc.from;
  return Math.max(1, Math.round(turn / facet));
}
