import type { AutoMovieArchetypeVaultingPole } from "../../sport/AutoMovieArchetypeVaultingPole";

export interface IVaultingPoleSeries {
  name: AutoMovieArchetypeVaultingPole.Series | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeVaultingPole.Dimension, number>>
  >;
}
