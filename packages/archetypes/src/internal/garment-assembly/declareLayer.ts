import type { AutoMovieArchetypeDressing as Dressing } from "../../models/garment/AutoMovieArchetypeDressing";

/**
 * Holds, passages and placements belong to one occurrence. Keep its source cut
 * intact so the compiler can resolve another use with a different support.
 * An empty list requests removal. Only an omitted list inherits the cut's list.
 */
export function declareLayer(
  params: Dressing.IParams | Dressing.IReference,
): Dressing.ILayer | Dressing.IReference {
  return { ...params };
}
