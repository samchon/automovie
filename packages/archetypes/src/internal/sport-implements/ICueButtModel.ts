import type { AutoMovieArchetypeCue } from "../../sport/AutoMovieArchetypeCue";

export interface ICueButtModel {
  name: AutoMovieArchetypeCue.Butt;
  figures: Readonly<{ butt: number }>;
}
