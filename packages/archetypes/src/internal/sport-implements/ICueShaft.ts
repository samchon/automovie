import type { AutoMovieArchetypeCue } from "../../sport/AutoMovieArchetypeCue";

export interface ICueShaft {
  name: AutoMovieArchetypeCue.Shaft;
  figures: Readonly<{ tip: number }>;
}
