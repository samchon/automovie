import type { AutoMovieArchetypeStartingBlock } from "../../sport/AutoMovieArchetypeStartingBlock";

export interface IStartingBlockModel {
  name: AutoMovieArchetypeStartingBlock.Model | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeStartingBlock.Dimension, number>>
  >;
}
