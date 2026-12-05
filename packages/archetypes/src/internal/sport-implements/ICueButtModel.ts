import type { AutoMovieArchetypeCue } from "../../sport/AutoMovieArchetypeCue";

export interface ICueButtModel {
  name: AutoMovieArchetypeCue.Butt | undefined;
  figures: Readonly<Partial<Record<AutoMovieArchetypeCue.Dimension, number>>>;
}
