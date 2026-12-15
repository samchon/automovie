import type { AutoMovieArchetypeCue } from "../../sport/equipment/AutoMovieArchetypeCue";

export interface ICueShaft {
  name: AutoMovieArchetypeCue.Shaft;
  figures: Readonly<{ tip: number }>;
}
