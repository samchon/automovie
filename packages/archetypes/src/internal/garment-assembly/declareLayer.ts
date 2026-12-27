import type { AutoMovieArchetypeDressing as Dressing } from "../../models/garment/AutoMovieArchetypeDressing";

export function declareLayer(
  { garment, holds, passages, ...layer }: Dressing.IParams,
): Dressing.ILayer {
  return {
    ...layer,
    garment: {
      ...garment,
      holds: holds ?? garment.holds,
      passages: passages ?? garment.passages,
    },
  };
}
