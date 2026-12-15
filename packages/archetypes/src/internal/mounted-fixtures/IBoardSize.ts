import type { AutoMovieArchetypeBoard } from "../../architecture/structure/AutoMovieArchetypeBoard";

/** A drawn board size and the dimensions it fixes. */
export interface IBoardSize {
  name: AutoMovieArchetypeBoard.Size | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeBoard.Dimension, number>>
  >;
}
