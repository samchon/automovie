import type { AutoMovieArchetypeProjectile } from "../../weapons/AutoMovieArchetypeProjectile";

export interface IStageTokenConstructionModel {
  name: AutoMovieArchetypeProjectile.Model | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeProjectile.Dimension, number>>
  >;
}
