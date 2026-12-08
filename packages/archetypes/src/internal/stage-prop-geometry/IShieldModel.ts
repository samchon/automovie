import type { AutoMovieArchetypeShield } from "../../weapons/AutoMovieArchetypeShield";

export interface IShieldModel {
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeShield.Dimension, number>>
  >;
}
