import type { AutoMovieArchetypeVaultingPole } from "../../sport/AutoMovieArchetypeVaultingPole";

export interface IVaultingPoleSeries {
  name: AutoMovieArchetypeVaultingPole.Series;
  figures: Readonly<{ length: number; rating?: number }>;
}
