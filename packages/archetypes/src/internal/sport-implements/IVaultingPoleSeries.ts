import type { AutoMovieArchetypeVaultingPole } from "../../sport/equipment/AutoMovieArchetypeVaultingPole";

export interface IVaultingPoleSeries {
  name: AutoMovieArchetypeVaultingPole.Series;
  figures: Readonly<{ length: number; rating?: number }>;
}
