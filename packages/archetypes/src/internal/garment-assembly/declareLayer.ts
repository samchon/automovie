import type { AutoMovieArchetypeDressing as Dressing } from "../../models/garment/AutoMovieArchetypeDressing";

export function declareLayer({ garment, placements, holds, passages, ...layer }: Dressing.IParams): Dressing.ILayer {
  return {
    ...layer,
    garment: {
      ...garment,
      holds: holds ?? garment.holds,
      passages: passages ?? garment.passages,
      pieces: garment.pieces.map((piece) => placements && Object.hasOwn(placements, piece.id)
        ? { ...piece, placement: placements[piece.id] }
        : piece),
    },
  };
}
