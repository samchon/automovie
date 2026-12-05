import type { AutoMovieArchetypeCue } from "../../sport/AutoMovieArchetypeCue";

export interface ICueShaft {
  name: AutoMovieArchetypeCue.Shaft | undefined;
  figures: Readonly<Partial<Record<AutoMovieArchetypeCue.Dimension, number>>>;
}
